#!/bin/bash
# Apapo setup for a fresh Ubuntu VM (Nobus instance "User Data"). Self-contained:
# it carries the deploy files (Dockerfile, nginx config, start script) and adds them to the
# clone if the repository does not have them yet. Builds one image (frontend plus API) and
# runs it on port 80. Secrets are generated on the VM. Log: /var/log/apapo-setup.log
set -euxo pipefail
exec > /var/log/apapo-setup.log 2>&1

REPO_URL="https://github.com/Mykelsown/APAPO_PROJECT.git"
BRANCH="master"
DOMAIN=""   # e.g. apapo.duckdns.org for HTTPS (DNS must point here first); empty means plain HTTP
APP_DIR="/opt/apapo"
KIT="/opt/apapo-deploy"
ENV_FILE="/etc/apapo.env"

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl git openssl
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

mkdir -p "$KIT/deploy"
cat > "$KIT/Dockerfile" <<'KITEOF'
# Apapo, frontend and backend in one image, served on one port (8080).
# nginx serves the React app and passes /api and /healthz to the Go API inside the container.
# Built from the repository root: Nobus Cube "Custom Repository" with "Dockerfile Present".

# 1. Frontend: built in real mode so it calls the Go API on the same origin.
FROM node:22-alpine AS web
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
ENV VITE_API_MODE=real VITE_API_BASE_URL=
RUN npm run build

# 2. Backend: static Go binary.
FROM golang:1.24-alpine AS api
WORKDIR /src
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o /out/api ./cmd/api

# 3. Runtime: unprivileged nginx (runs as a non-root user, listens on 8080) plus the API.
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/start.sh /usr/local/bin/start.sh
COPY --from=api /out/api /usr/local/bin/api
COPY --from=web /app/dist /usr/share/nginx/html
# Demo defaults. Override APP_SECRET and ENCRYPTION_KEY on the host; see DEPLOY.md.
ENV PROVIDER=mock \
    TRUST_PROXY=true \
    DEV_OTP=123456 \
    SCAN_INTERVAL_SECONDS=10
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=4s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["/bin/sh", "/usr/local/bin/start.sh"]
KITEOF
cat > "$KIT/.dockerignore" <<'KITEOF'
.git
**/node_modules
frontend/dist
**/.env
**/.env.*
!**/.env.example
backend/bin
docs
*.md
.impeccable
KITEOF
cat > "$KIT/deploy/nginx.conf" <<'KITEOF'
# Serves the built React app and forwards API calls to the Go API on 127.0.0.1:9000.
server {
    listen 8080;
    server_tokens off;
    root /usr/share/nginx/html;
    client_max_body_size 1m;

    location /api/ {
        proxy_pass http://127.0.0.1:9000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        # The API reads the last entry, which nginx adds here (TRUST_PROXY=true).
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 90s;
    }

    location = /healthz {
        proxy_pass http://127.0.0.1:9000;
        access_log off;
    }

    # Hashed build files never change, so browsers may cache them for a year.
    location /assets/ {
        try_files $uri =404;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Single page app: unknown paths load index.html so client routes work on refresh.
    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache";
    }
}
KITEOF
cat > "$KIT/deploy/start.sh" <<'KITEOF'
#!/bin/sh
# Starts the Go API on 127.0.0.1:9000 and nginx on 8080. If either stops, the container
# stops too, so the platform restarts it.
export ADDR=127.0.0.1:9000
api &
API_PID=$!
nginx -g 'daemon off;' &
NGINX_PID=$!

stop() {
  kill -INT "$API_PID" 2>/dev/null
  kill -QUIT "$NGINX_PID" 2>/dev/null
  wait
  exit 0
}
trap stop TERM INT

while kill -0 "$API_PID" 2>/dev/null && kill -0 "$NGINX_PID" 2>/dev/null; do
  sleep 2
done
echo "start.sh: a process stopped, shutting down" >&2
kill -INT "$API_PID" 2>/dev/null
kill -QUIT "$NGINX_PID" 2>/dev/null
wait
exit 1
KITEOF

if [ ! -f "$ENV_FILE" ]; then
  cat > "$ENV_FILE" <<ENVEOF
APP_SECRET=$(openssl rand -hex 32)
ENCRYPTION_KEY=$(openssl rand -base64 32)
PROVIDER=mock
DEV_OTP=123456
TRUST_PROXY=true
SCAN_INTERVAL_SECONDS=10
ENVEOF
  chmod 600 "$ENV_FILE"
fi

cat > /usr/local/bin/apapo-deploy <<'DEPLOYEOF'
#!/bin/bash
# Pulls the latest commit, adds the deploy kit if the repo lacks it, rebuilds and restarts.
set -euo pipefail
REPO_URL="https://github.com/Mykelsown/APAPO_PROJECT.git"
BRANCH="master"
APP_DIR="/opt/apapo"
KIT="/opt/apapo-deploy"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" checkout -f -B "$BRANCH" "origin/$BRANCH"
  git -C "$APP_DIR" clean -fdx
else
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi
if [ ! -f "$APP_DIR/Dockerfile" ]; then
  cp -r "$KIT/." "$APP_DIR/"
fi
PUBLISH=80:8080   # behind Caddy (deploy/enable-https.sh) only localhost may reach the app
if docker ps -a --format "{{.Names}}" | grep -qx caddy; then PUBLISH=127.0.0.1:8080:8080; fi
NETWORK=""   # deploy/enable-postgres.sh creates apapo-net for the database
if docker network inspect apapo-net >/dev/null 2>&1; then NETWORK="--network apapo-net"; fi
docker build -t apapo:latest "$APP_DIR"
docker rm -f apapo >/dev/null 2>&1 || true
docker run -d --name apapo $NETWORK --restart unless-stopped --env-file /etc/apapo.env -p "$PUBLISH" apapo:latest
docker image prune -f >/dev/null
echo "Apapo deployed. Check: curl http://127.0.0.1:8080/healthz"
DEPLOYEOF
chmod +x /usr/local/bin/apapo-deploy

/usr/local/bin/apapo-deploy
sleep 10
curl -fsS http://127.0.0.1:8080/healthz
if [ -n "$DOMAIN" ] && [ -f "$APP_DIR/deploy/enable-https.sh" ]; then
  bash "$APP_DIR/deploy/enable-https.sh" "$DOMAIN"
fi
echo "APAPO SETUP DONE"
