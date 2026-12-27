# Apapo

[![Test and deploy](https://github.com/Mykelsown/APAPO_PROJECT/actions/workflows/deploy.yml/badge.svg)](https://github.com/Mykelsown/APAPO_PROJECT/actions/workflows/deploy.yml)

**Live demo: [apapo.duckdns.org](https://apapo.duckdns.org)**

Apapo (Yoruba for "combined") brings a person's bank accounts into one app. You see one total balance, pay one amount from several accounts at once, and split incoming money across accounts by rules you set.

> **This is a demo.** Every bank in it is simulated and no real money moves. Please do not enter a real BVN, or a PIN you use anywhere else.

## Contents

- [What it does](#what-it-does)
- [Try the live demo](#try-the-live-demo)
- [What is in this repo](#what-is-in-this-repo)
- [Run it on your machine](#run-it-on-your-machine)
- [Settings](#settings)
- [Tests](#tests)
- [Demo walkthrough](#demo-walkthrough)
- [Deployment](#deployment)
- [What is not built yet](#what-is-not-built-yet)
- [Docs](#docs)
- [Contributing](#contributing)
- [Who builds it](#who-builds-it)

## What it does

- **One view of every account:** total balance, a card per bank, and one searchable activity feed. Linking a bank needs consent, which lasts 90 days and can be revoked at any time.
- **Split-Pay:** pays one amount from up to four accounts. If one bank fails partway, the earlier debits are reversed. If a reversal also fails, the payment is marked as needing attention and Apapo keeps retrying.
- **Split-Receive:** divides each confirmed incoming payment across up to five destinations, by percentage or fixed amount, and keeps a ledger where sent + held + kept always equals the credit.
- **Safe Send:** checks the recipient before money moves and rates the risk as low, unknown or high, using scam reports, name mismatches, unusual amounts and duplicates.
- **Shield:** warns you when you are about to send money that matches a credit the bank has not confirmed.
- **Spending insights:** shows which categories changed against last month and the numbers behind each change, with CSV export of transactions.
- **Security:** a PIN on every payment, a daily limit, a list of active sessions, sign out everywhere, and an audit trail. PINs are hashed with argon2id and bank tokens are encrypted with AES-256-GCM.

## Try the live demo

Open [apapo.duckdns.org](https://apapo.duckdns.org) and use one of these:

| Option | How |
| --- | --- |
| Ready-made user (Bola) | Sign in with phone `08098765432` and PIN `5912` |
| Your own test user | Create an account with a made up Nigerian phone number. The code is always `123456`, the BVN can be any 11 digits, and you choose the PIN |

Then link a few banks. To see a rollback or make money arrive, open the profile menu and choose **Sandbox Toolkit**.

The demo is shared, so other people may be using Bola's account. Simulated bank balances go back to their starting amounts each time the app is redeployed.

## What is in this repo

| Folder | What lives there | Built with |
| --- | --- | --- |
| `backend` | The API, database migrations and simulated banks | Go 1.24, Postgres 16 (optional) |
| `frontend` | The web app | React 19, TypeScript, Vite, Tailwind CSS 4 |
| `mobile` | The iOS and Android app | Expo 58, React Native, Expo Router |
| `marketing` | The public marketing site (not deployed yet) | React 19, Vite, Tailwind CSS 4 |
| `shared` | API client, types and money helpers used by the web and mobile apps | TypeScript |
| `e2e` | End to end tests across all of the above | Vitest, Playwright |
| `deploy` | Server setup, HTTPS and database scripts | Shell, nginx, Caddy |
| `scripts` | The command line demo | Shell |
| `docs` | API contract, frontend notes and build log | Markdown |

Money is always a whole number of kobo, never a decimal, so rounding can't lose any of it.

## Run it on your machine

You need Go 1.24 or newer and Node 22. You also need pnpm for the mobile app, and Docker only if you want Postgres or the full image.

```bash
git clone https://github.com/Mykelsown/APAPO_PROJECT.git
cd APAPO_PROJECT
```

### 1. Backend

```bash
make run
```

The API starts on http://localhost:8080 with simulated banks, no database, and a fixed sign in code of `123456`. Everything is in memory, so a restart resets it.

To use Postgres too, run `make up` instead. It starts the API and the database in Docker. Set `API_PORT` to use another port on your machine.

### 2. Web app

With the backend running, in a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. The dev server passes `/api` calls to the backend on port 8080. Set `APAPO_BACKEND_URL` if yours runs somewhere else.

### 3. Mobile app

```bash
cd mobile
pnpm install
pnpm start
```

Then press `a` for Android or `i` for iOS. The simulators find the backend on your machine by themselves. Two cases need a setting:

- **A real phone:** start with `EXPO_PUBLIC_API_BASE_URL=http://<your computer's local IP>:8080 pnpm start`.
- **The browser version (`pnpm web`):** start the backend with `ALLOWED_ORIGIN=http://localhost:8082 make run`, because the API refuses other browser origins by default.

### 4. Marketing site

```bash
cd marketing
npm ci
npm run dev -- --port 4173
```

It does not need the backend.

### Everything in one container

This is the same image the live demo runs:

```bash
docker build -t apapo .
docker run --rm -p 8080:8080 -e APP_SECRET=local-test -e ENCRYPTION_KEY=$(openssl rand -base64 32) apapo
```

Open http://localhost:8080.

## Settings

The backend reads these from the environment. None are needed for `make run`.

| Variable | What it does | Default |
| --- | --- | --- |
| `ADDR` | Address the API listens on | `:8080` |
| `PROVIDER` | `mock` for simulated banks | `mock` |
| `DATABASE_URL` | Postgres connection string. Empty means everything stays in memory | empty |
| `APP_SECRET` | Long random text that protects stored codes, BVNs and scam reports | a development value |
| `ENCRYPTION_KEY` | 32 byte key for bank tokens, from `openssl rand -base64 32` | derived, for development only |
| `DEV_OTP` | Fixed sign in code for demos | empty (`make run` sets `123456`) |
| `ALLOWED_ORIGIN` | The one other browser origin allowed to call the API | none |
| `TRUST_PROXY` | `true` only behind a proxy you run | `false` |
| `SCAN_INTERVAL_SECONDS` | How often Split-Receive looks for new credits. `0` turns it off | `10` |

[`backend/.env.example`](backend/.env.example) lists them all. The server does not read a `.env` file by itself, so load it first:

```bash
cd backend
cp .env.example .env    # then edit it; clear DATABASE_URL to run without Postgres
set -a; . ./.env; set +a
go run ./cmd/api
```

Never commit real values. `.env` is already ignored by git.

## Tests

Install each folder's packages first, with `npm ci` (or `pnpm install` in `mobile`).

| What | Command |
| --- | --- |
| Backend | `make test` |
| Web app | `cd frontend && npm test` |
| Marketing site | `cd marketing && npm test` |
| Shared code | `cd shared && npm test` |
| Mobile app | `cd mobile && pnpm test` |
| End to end, API | `cd e2e && npm run test:api` |
| End to end, browser | `cd e2e && npx playwright install chromium && npm run test:ui` |

- The Postgres tests are skipped unless `TEST_DATABASE_URL` is set. They delete data, so point it at an empty throwaway database.
- The end to end tests need the backend running with `DEV_OTP=123456`. The browser tests also need the web app on port 5173, the marketing site on 4173 and the mobile web version on 8082. The `E2E_*` variables in [`e2e/src/helpers/fixtures.ts`](e2e/src/helpers/fixtures.ts) change those addresses.
- GitHub Actions runs the backend and web app tests on every pull request into `master`.

## Demo walkthrough

`make demo` walks through all of this from the command line in about five minutes, with `make run` going in another terminal. It needs Python 3. The payments change the simulated balances, so restart the server before each run.

1. Sign in as user one (`08012345678`, PIN `4821`) and user two, Bola (`08098765432`, PIN `5912`). User one is signed up on the first run with code `123456` and any 11 digit BVN. Bola is ready from the start.
2. User one links four banks and sees one balance.
3. User two links two more banks and sets Split-Receive rules: 30 percent to savings, 40 percent to spending.
4. User one sends ₦20,000 to user two by phone number. The lookup shows only a masked name, and retrying with the same key does not pay twice.
5. User two's rules split that credit, and the ledger balances.
6. A simulated ₦200,000 salary arrives for user two and splits the same way.
7. Safe Send rates a payment to the reported account `9000000001` as high risk, and a clean Apapo user as not.
8. Rollback: the last account is made to fail during a ₦150,000 payment, and every earlier debit is reversed.
9. Hold and retry: a reversal is made to fail too, so the payment waits in needs attention. Once the fault clears, the retry worker finishes the rollback.
10. Split-Pay sends ₦150,000 to an outside recipient with nothing failing.
11. Shield warns about the unconfirmed ₦80,000 credit.
12. History and recent recipients show only user one's own payments.
13. User one cannot read user two's Split-Receive runs.

## Deployment

The root `Dockerfile` builds one image that serves the web app and the API together on port 8080. The live demo runs that image on a Nobus Ubuntu server, with Caddy handling HTTPS.

A merge into `master` runs the backend and web app tests, then deploys to the live server and checks that it is healthy. Every deploy restarts the app and resets the simulated bank balances, so avoid merging during a presentation.

For any host, set `APP_SECRET` and `ENCRYPTION_KEY` to your own values and keep them safe. If you lose `ENCRYPTION_KEY`, users have to link their banks again. The image sets `DEV_OTP=123456` so anyone can sign in to the demo, which means it must not be used with real users as it is.

[DEPLOY.md](DEPLOY.md) has the full steps: server setup, HTTPS, Postgres and automatic deploys.

## What is not built yet

- **Real banks:** `backend/internal/bank/real` holds an adapter, but its API shape is assumed and it has never been connected to a real provider.
- **Real identity checks and SMS:** BVN checks are simulated and sign in codes are not sent to phones.
- **Marketing site hosting:** it runs locally only.
- **App stores:** the mobile app runs through Expo and has not been published.

## Docs

- [API contract](docs/api-contract.md): what the frontend and backend agree on
- [Frontend notes](docs/FRONTEND_NOTES.md): how the screens should use the API, in plain words
- [Deployment guide](DEPLOY.md): hosting, HTTPS, database and automatic deploys
- [Build progress](docs/PROGRESS.md): the backend's phases and what was checked in each

## Contributing

1. Work on a branch and open a pull request into `master`. A merge into `master` goes live, so the tests must pass first.
2. If an endpoint changes, update the [API contract](docs/api-contract.md) in the same pull request.
3. Never commit secrets.
4. Commits go under your own name and email. No commit or commit message may list an AI as author, co-author or contributor, so no `Co-Authored-By` or "Generated with" lines.

## Who builds it

- I'm Micheal Samuel ([@Mykelsown](https://github.com/Mykelsown)). I build the Go backend and run the deployment.
- My partner [@Hayzedid](https://github.com/Hayzedid) builds the web app, mobile app and marketing site.

Found a problem or have a question? [Open an issue](https://github.com/Mykelsown/APAPO_PROJECT/issues).
