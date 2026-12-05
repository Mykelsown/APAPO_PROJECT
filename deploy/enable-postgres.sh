#!/bin/bash
# Gives an Apapo VM a Postgres database so data survives restarts and redeploys.
# Usage on the VM: sudo bash enable-postgres.sh
#
# Runs postgres:16 as the container "apapo-db" on a private Docker network ("apapo-net"),
# with its data in the Docker volume "apapo_pgdata". The database is not published on any
# host port; only containers on apapo-net can reach it. The password is generated here and
# stored in /etc/apapo-db.env and, as DATABASE_URL, in /etc/apapo.env (both chmod 600).
# apapo-deploy is updated to join the app container to apapo-net, then redeployed.
# Safe to run again. The first run resets the in-memory demo data one last time.
set -euo pipefail
NET=apapo-net
DB=apapo-db
ENV_FILE=/etc/apapo.env
DB_ENV=/etc/apapo-db.env

docker network inspect "$NET" >/dev/null 2>&1 || docker network create "$NET" >/dev/null

if ! grep -q '^DATABASE_URL=' "$ENV_FILE"; then
  PW=$(openssl rand -hex 24)
  umask 077
  printf 'POSTGRES_USER=apapo\nPOSTGRES_DB=apapo\nPOSTGRES_PASSWORD=%s\n' "$PW" > "$DB_ENV"
  printf 'DATABASE_URL=postgres://apapo:%s@%s:5432/apapo?sslmode=disable\n' "$PW" "$DB" >> "$ENV_FILE"
  chmod 600 "$DB_ENV" "$ENV_FILE"
fi

if ! docker ps -a --format '{{.Names}}' | grep -qx "$DB"; then
  docker run -d --name "$DB" --restart unless-stopped --network "$NET" \
    --env-file "$DB_ENV" -v apapo_pgdata:/var/lib/postgresql/data \
    --health-cmd 'pg_isready -U apapo -d apapo' --health-interval 5s --health-retries 12 \
    postgres:16-alpine >/dev/null
fi
docker start "$DB" >/dev/null

for _ in $(seq 1 30); do
  docker exec "$DB" pg_isready -U apapo -d apapo >/dev/null 2>&1 && break
  sleep 2
done
docker exec "$DB" pg_isready -U apapo -d apapo

# apapo-deploy joins the app to apapo-net whenever that network exists.
if ! grep -q 'NETWORK=' /usr/local/bin/apapo-deploy; then
  sed -i 's|^docker build |NETWORK=""\nif docker network inspect apapo-net >/dev/null 2>\&1; then NETWORK="--network apapo-net"; fi\ndocker build |' /usr/local/bin/apapo-deploy
  sed -i 's|docker run -d --name apapo --restart unless-stopped |docker run -d --name apapo $NETWORK --restart unless-stopped |' /usr/local/bin/apapo-deploy
fi

/usr/local/bin/apapo-deploy
sleep 8
docker logs apapo 2>&1 | grep -E 'migrations applied|database|config:' | tail -3
curl -fsS http://127.0.0.1:8080/healthz && echo
echo "POSTGRES READY"
