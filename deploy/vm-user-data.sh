#!/bin/bash
# Apapo setup for a fresh Ubuntu VM. Paste into "User Data" when creating a Nobus instance.
# Installs Docker, clones the repo, builds the single image (frontend plus API) and runs it
# on port 80. Secrets are generated on the VM, so nothing secret is typed into the form.
# Progress log on the VM: /var/log/apapo-setup.log
set -euxo pipefail
exec > /var/log/apapo-setup.log 2>&1

REPO_URL="https://github.com/Mykelsown/APAPO_PROJECT.git"
BRANCH="master"
DOMAIN=""   # e.g. apapo.duckdns.org for HTTPS (DNS must point here first); empty means plain HTTP
APP_DIR="/opt/apapo"
ENV_FILE="/etc/apapo.env"

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl git openssl
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

# Settings, written once. Edit /etc/apapo.env later and run apapo-deploy to apply.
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

# Redeploy command: pulls the latest commit, rebuilds and restarts the container.
cat > /usr/local/bin/apapo-deploy <<DEPLOYEOF
#!/bin/bash
set -euo pipefail
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" checkout -B "$BRANCH" "origin/$BRANCH"
else
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi
PUBLISH=80:8080   # behind Caddy (deploy/enable-https.sh) only localhost may reach the app
if docker ps -a --format "{{.Names}}" | grep -qx caddy; then PUBLISH=127.0.0.1:8080:8080; fi
NETWORK=""   # deploy/enable-postgres.sh creates apapo-net for the database
if docker network inspect apapo-net >/dev/null 2>&1; then NETWORK="--network apapo-net"; fi
docker build -t apapo:latest "$APP_DIR"
docker rm -f apapo >/dev/null 2>&1 || true
docker run -d --name apapo \$NETWORK --restart unless-stopped --env-file "$ENV_FILE" -p "\$PUBLISH" apapo:latest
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
