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
    body: JSON.stringify(body),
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
