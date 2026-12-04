#!/bin/bash
# Adds HTTPS to an Apapo VM set up with deploy/vm-user-data*.sh.
# Usage on the VM: sudo bash enable-https.sh <domain>      e.g. apapo.duckdns.org
#
# Caddy runs on the host (ports 80 and 443), gets a Let's Encrypt certificate for the domain,
# renews it by itself, and forwards to the app container, which then listens on
# 127.0.0.1:8080 only. Plain HTTP visits are redirected to https://<domain>.
# Needs: the domain's DNS pointing at this VM, and inbound TCP 80 and 443 open.
# Safe to run again. Running apapo-deploy resets the in-memory demo data.
set -euo pipefail
DOMAIN="${1:?usage: enable-https.sh <domain>}"

mkdir -p /etc/caddy
cat > /etc/caddy/Caddyfile <<EOF
$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:8080
}

# Visits by IP address or any other name go to the domain.
http:// {
	redir https://$DOMAIN{uri} permanent
}
EOF

# The app must give up port 80 before Caddy can take it.
docker rm -f apapo >/dev/null 2>&1 || true
docker rm -f caddy >/dev/null 2>&1 || true
docker run -d --name caddy --restart unless-stopped --network host \
  -v /etc/caddy/Caddyfile:/etc/caddy/Caddyfile:ro \
  -v caddy_data:/data -v caddy_config:/config \
  caddy:2-alpine

# apapo-deploy publishes on 127.0.0.1:8080 once the caddy container exists.
sed -i -E 's#-p [^ ]+ apapo:latest#-p "$PUBLISH" apapo:latest#' /usr/local/bin/apapo-deploy
if ! grep -q 'PUBLISH=' /usr/local/bin/apapo-deploy; then
  sed -i 's|^docker build |PUBLISH=80:8080\nif docker ps -a --format "{{.Names}}" \| grep -qx caddy; then PUBLISH=127.0.0.1:8080:8080; fi\ndocker build |' /usr/local/bin/apapo-deploy
fi
/usr/local/bin/apapo-deploy

for _ in $(seq 1 30); do
  if curl -fsS "https://$DOMAIN/healthz" >/dev/null 2>&1; then
    echo "HTTPS ready: https://$DOMAIN"
    exit 0
  fi
  sleep 3
done
echo "HTTPS not answering yet. Check: sudo docker logs caddy" >&2
exit 1
