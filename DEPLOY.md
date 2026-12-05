# Deploying Apapo (frontend and backend together)

The root `Dockerfile` builds **one image** that serves the whole app on **port 8080**:

- the React app, built in real mode (`VITE_API_MODE=real`), served by nginx;
- `/api/...` and `/healthz`, passed by nginx to the Go API running inside the same container.

One URL serves everything, so there is no CORS to configure. Banks are simulated (`PROVIDER=mock`).
With no `DATABASE_URL`, all data is in memory: a restart or redeploy resets the demo, which is what the demo needs.

## Settings

| Variable | Value | Notes |
|---|---|---|
| `APP_SECRET` | `openssl rand -hex 32` | Required. Keep it the same between deploys. |
| `ENCRYPTION_KEY` | `openssl rand -base64 32` | Required outside local testing. |
| `PROVIDER` | `mock` | Default in the image. |
| `DEV_OTP` | `123456` | Default in the image. Demo sign in code. |
| `TRUST_PROXY` | `true` | Default in the image (nginx in the container sets `X-Forwarded-For`). |
| `DATABASE_URL` | set by `deploy/enable-postgres.sh` | Postgres connection. Without it all data is in memory and every restart resets it. |
| `ALLOWED_ORIGIN` | leave unset | Not needed: frontend and API share one origin. |

## Option A: Nobus Cube

Create Cube: Deployment Type **Standard**, Service Configuration **Custom Repository**,
Repository URL `https://github.com/Mykelsown/APAPO_PROJECT.git`, Branch `master`, Container Port **8080**,
tick **Dockerfile Present** only, smallest spec (about 1 vCPU, 1 GB). Add the variables `APP_SECRET` and
`ENCRYPTION_KEY`. Launch, then open the Cube's URL.

## Option B: Nobus Instance (Ubuntu VM)

1. Compute > Instances > Create Instance: Ubuntu 22.04 or 24.04, smallest flavor with at least 1 GB RAM (2 GB is safer for the build), 20 GB disk, a keypair.
2. Network: one that gives a public IP (or attach a floating IP after).
3. Security group: allow inbound TCP 22, 80 and 443.
4. User Data: paste all of `deploy/vm-user-data.sh`. It generates the secrets on the VM. For HTTPS from the start, set `DOMAIN` at the top of the script to a name whose DNS already points at the VM's public IP.
5. Wait about 5 to 8 minutes (first build), then open `http://<public-ip>/`.

On the VM: setup log `sudo tail -50 /var/log/apapo-setup.log` (ends with `APAPO SETUP DONE`),
redeploy after a new commit `sudo apapo-deploy`, app logs `sudo docker logs -f apapo`,
reset the demo `sudo docker restart apapo`.

## HTTPS on the VM

`deploy/enable-https.sh` puts Caddy in front of the app. Caddy listens on ports 80 and 443, gets a free
Let's Encrypt certificate for the domain and renews it by itself. The app container then listens on
`127.0.0.1:8080` only, and every plain HTTP visit (by domain or by IP) is redirected to `https://<domain>`.

1. Point the domain at the VM's public IP (for DuckDNS, set the IP on the DuckDNS page).
2. Open inbound TCP 80 and 443 in the security group.
3. On the VM, from the repository checkout: `sudo bash /opt/apapo/deploy/enable-https.sh <domain>`.
   It ends with `HTTPS ready`.

After that, `sudo apapo-deploy` keeps working as before: it sees the Caddy container and publishes the
app on localhost only. The certificate is kept in the Docker volume `caddy_data`, so restarts and
redeploys reuse it. Caddy logs: `sudo docker logs caddy`. nginx in the container takes the visitor's
address from Caddy's `X-Forwarded-For`, so the API's per IP limits still see real users.

Live today: https://apapo.duckdns.org

## Postgres on the VM

`deploy/enable-postgres.sh` gives the VM a database so data survives restarts and redeploys. Run it
once on the VM: `sudo bash /opt/apapo/deploy/enable-postgres.sh` (it ends with `POSTGRES READY`).

It runs `postgres:16-alpine` as the container `apapo-db` on a private Docker network `apapo-net`,
with its data in the volume `apapo_pgdata`. The database is not published on any host port. The
password is generated on the VM and stored in `/etc/apapo-db.env` and, as `DATABASE_URL`, in
`/etc/apapo.env`. `apapo-deploy` joins the app to `apapo-net` whenever that network exists, and the
API applies its migrations on start.

Saved in Postgres: users, sessions, linked banks, payments, audit log, category overrides and limits.
Still in memory: the simulated banks' balances, which return to their starting amounts after a
restart. To start the demo from empty: `sudo docker exec apapo-db psql -U apapo -d apapo -c
'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'` and then `sudo docker restart apapo`.

## Automatic deploys (GitHub Actions)

`.github/workflows/deploy.yml` runs the backend and frontend tests on every pull request into
`master`. When something is merged into `master`, it runs them again and, if they pass, connects
to the VM and runs `apapo-deploy`, then checks `https://<domain>/healthz`. A deploy can also be
started by hand from the Actions tab (Run workflow).

The connection uses a separate SSH key that can do only two things. On the VM, its line in
`~/.ssh/authorized_keys` forces `/usr/local/bin/apapo-deploy-gate`, which accepts `check` or
`deploy` and refuses anything else, with no shell and no forwarding. The private half is stored
in the repository secret `APAPO_DEPLOY_KEY`. To replace it: make a new key pair, swap the public
half in `authorized_keys` (keep the `command=...,restrict` prefix), and update the secret.

Every deploy restarts the app. With Postgres enabled, accounts and payments are kept, but the
simulated bank balances reset, so avoid merging into `master` during a presentation.

## Checks after deploying

- `https://<host>/healthz` (or `http://` without HTTPS) returns `{"status":"ok"}`.
- `http://<host>/` shows the app. Log in with `08012345678` and PIN `4821` (or `08098765432`, PIN `5912`).
- In the logs, the `config:` line shows `provider=mock` and `encryption_key=set`.

## Local test

```bash
docker build -t apapo .
docker run --rm -p 8080:8080 -e APP_SECRET=local-test -e ENCRYPTION_KEY=$(openssl rand -base64 32) apapo
```

Then open http://localhost:8080 and run `scripts/demo.sh http://localhost:8080`.
