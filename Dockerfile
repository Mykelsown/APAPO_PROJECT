# Apapo, frontend and backend in one image, served on one port (8080).
# nginx serves the React app and passes /api and /healthz to the Go API inside the container.
# Built from the repository root: Nobus Cube "Custom Repository" with "Dockerfile Present".

# 1. Frontend: built in real mode so it calls the Go API on the same origin.
FROM node:22-alpine AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY shared/ /app/shared/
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
COPY --from=web /app/frontend/dist /usr/share/nginx/html
# Demo defaults. Override APP_SECRET and ENCRYPTION_KEY on the host; see DEPLOY.md.
ENV PROVIDER=mock \
    TRUST_PROXY=true \
    DEV_OTP=123456 \
    SCAN_INTERVAL_SECONDS=10
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=4s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["/bin/sh", "/usr/local/bin/start.sh"]
