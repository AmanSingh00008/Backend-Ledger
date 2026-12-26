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
MongoDB connects. Startup waits up to 8 seconds for server selection by default;
set `MONGO_CONNECT_TIMEOUT_MS` (1000–60000) for slower development networks.

| Endpoint | Input or effect |
| --- | --- |
| `GET /api/health` | Non-cacheable process liveness; does not probe MongoDB |
| `GET /api/ready` | 200 when Mongoose reports connected; 503 otherwise |
| `POST /api/auth/register` | JSON with `username`, `email`, `password`; creates an account and sets the token cookie |
| `POST /api/auth/login` | JSON with `email`, `password`; verifies credentials and sets the token cookie |
| `POST /api/auth/logout` | Clears the browser's token cookie; it does not revoke a previously issued JWT |

Run `npm test` for HTTP and model checks using synthetic data and database
stubs. These tests do not require a running MongoDB server.

## Smoke-check the service

After starting it locally, run:

```sh
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/api/ready
curl -i -X POST http://localhost:3000/api/ready
```

Both GET responses use `Cache-Control: no-store`; the POST should return 405.
Readiness reports the connection state observed by Mongoose, not an active
database round-trip. Use liveness for process restarts and readiness when
deciding whether to route traffic to the app.

Responses handled by Express include a generated `X-Request-Id`. For unexpected 500 errors,
the server logs that ID without logging the request body or credentials.

On SIGINT or SIGTERM, the process stops accepting requests, closes remaining
HTTP connections after ten seconds if needed, and disconnects from MongoDB.

HTTP receive timeouts are explicit: 15 seconds for headers, 120 seconds for the complete request, and 5 seconds of idle keep-alive time. Node checks incomplete connections every second so receive deadlines are enforced on a shorter sweep than its default 30 seconds. These are transport receive limits, not application execution deadlines.

The API logs requests taking at least one second and premature response closes as structured events with request ID and duration. Logs omit URLs, headers, cookies, and request bodies.

Requests rejected by the HTTP server before they reach Express (for example,
partial headers that time out) cannot receive an application request ID or
produce an application timing event. The HTTP regression suite also exercises
correlation of completed and interrupted responses over real sockets.
