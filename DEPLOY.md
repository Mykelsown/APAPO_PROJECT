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
| `DATABASE_URL` | leave unset | Set only to use Postgres; then a restart no longer resets the demo. |
| `ALLOWED_ORIGIN` | leave unset | Not needed: frontend and API share one origin. |

## Option A: Nobus Cube

Create Cube: Deployment Type **Standard**, Service Configuration **Custom Repository**,
Repository URL `https://github.com/Mykelsown/APAPO_PROJECT.git`, Branch `master`, Container Port **8080**,
tick **Dockerfile Present** only, smallest spec (about 1 vCPU, 1 GB). Add the variables `APP_SECRET` and
`ENCRYPTION_KEY`. Launch, then open the Cube's URL.

## Option B: Nobus Instance (Ubuntu VM)

1. Compute > Instances > Create Instance: Ubuntu 22.04 or 24.04, smallest flavor with at least 1 GB RAM (2 GB is safer for the build), 20 GB disk, a keypair.
2. Network: one that gives a public IP (or attach a floating IP after).
3. Security group: allow inbound TCP 22 and 80.
4. User Data: paste all of `deploy/vm-user-data.sh`. It generates the secrets on the VM.
5. Wait about 5 to 8 minutes (first build), then open `http://<public-ip>/`.

On the VM: setup log `sudo tail -50 /var/log/apapo-setup.log` (ends with `APAPO SETUP DONE`),
redeploy after a new commit `sudo apapo-deploy`, app logs `sudo docker logs -f apapo`,
reset the demo `sudo docker restart apapo`.

## Checks after deploying

- `http://<host>/healthz` returns `{"status":"ok"}`.
- `http://<host>/` shows the app. Log in with `08012345678` and PIN `4821` (or `08098765432`, PIN `5912`).
- In the logs, the `config:` line shows `provider=mock` and `encryption_key=set`.

## Local test

```bash
docker build -t apapo .
docker run --rm -p 8080:8080 -e APP_SECRET=local-test -e ENCRYPTION_KEY=$(openssl rand -base64 32) apapo
```

Then open http://localhost:8080 and run `scripts/demo.sh http://localhost:8080`.
