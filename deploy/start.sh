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
