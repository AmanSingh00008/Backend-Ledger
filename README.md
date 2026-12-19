# Backend Ledger

A small Express and MongoDB API with account registration, login, and logout.
This repository currently contains account endpoints, not ledger or password
reset functionality.

## Run locally

Use Node.js 24, npm, and a local MongoDB server. Run:

```sh
npm ci
cp .env.example .env
npm start
```

Before starting, set `MONGO_URI` to a development database and replace the
example `JWT_SECRET` with a long random value. Keep `.env` out of version
control. The development server defaults to port 3000 and listens only after
MongoDB connects.

| Endpoint | Input or effect |
| --- | --- |
| `GET /api/health` | Non-cacheable process liveness; does not probe MongoDB |
| `POST /api/auth/register` | JSON with `username`, `email`, `password`; creates an account and sets the token cookie |
| `POST /api/auth/login` | JSON with `email`, `password`; verifies credentials and sets the token cookie |
| `POST /api/auth/logout` | Clears the browser's token cookie; it does not revoke a previously issued JWT |

Run `npm test` for HTTP and model checks using synthetic data and database
stubs. These tests do not require a running MongoDB server.
