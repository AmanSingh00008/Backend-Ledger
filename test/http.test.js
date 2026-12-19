const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const app = require("../src/app");

test("auth router starts and logout clears the token without a database", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(`${origin}/api/auth/logout`, { method: "POST" });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /^token=;/);
  assert.equal((await response.json()).message, "Logged out successfully");
});

const jwt = require("jsonwebtoken");
const User = require("../src/models/user.model");
process.env.JWT_SECRET = "isolated-http-test-key";

async function authPost(t, path, body) {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  return fetch(`http://127.0.0.1:${server.address().port}/api/auth/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("registration returns the same signed token in JSON and the session cookie", async (t) => {
  t.mock.method(User, "findOne", async () => null);
  t.mock.method(User, "create", async ({ username, email }) => ({
    _id: "example-user-id", username, email,
  }));
  const response = await authPost(t, "register", {
    username: "example", email: "example@example.test", password: "test-password",
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).userId, body.user.id);
  const cookie = response.headers.get("set-cookie");
  assert.ok(cookie.startsWith(`token=${body.token};`));
  assert.match(cookie, /HttpOnly/);
});

test("empty registration form returns 400 without fetching from the database", async (t) => {
  const find = t.mock.method(User, "findOne", async () => null);
  const response = await authPost(t, "register", {});
  assert.equal(response.status, 400);
  assert.equal(find.mock.callCount(), 0);
});

test("login issues a cookie only after successful asynchronous password verification", async (t) => {
  const user = {
    _id: "example-user-id", id: "example-user-id", email: "example@example.test",
    username: "example", comparePassword: async () => true,
  };
  t.mock.method(User, "findOne", () => ({ select: async () => user }));
  const response = await authPost(t, "login", {
    email: user.email, password: "test-password",
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).name, user.username);
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /^token=.+;.*HttpOnly/);
});

test("login returns 401 and sets no cookie when verification fails", async (t) => {
  t.mock.method(User, "findOne", () => ({
    select: async () => ({ comparePassword: async () => false }),
  }));
  const response = await authPost(t, "login", {
    email: "example@example.test", password: "different",
  });
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("set-cookie"), null);
  assert.equal((await response.json()).message, "Email or password is invalid");
});

test("liveness responds without database access and is not cached", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("unknown API paths give a JSON 404", async (t) => {
  const response = await authPost(t, "not-a-route", {});
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { message: "Route not found" });
});

test("malformed and oversized JSON get actionable parser responses", async (t) => {
  const bad = await authPost(t, "register", "{");
  assert.equal(bad.status, 400);
  assert.deepEqual(await bad.json(), { message: "Request body is not valid JSON" });
  const large = await authPost(t, "register", { padding: "x".repeat(110_000) });
  assert.equal(large.status, 413);
  assert.deepEqual(await large.json(), { message: "Request body is too large" });
});
