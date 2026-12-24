const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const mongoose = require("mongoose");
const app = require("../src/app");

async function call(t, path, init) {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  return fetch(`http://127.0.0.1:${server.address().port}${path}`, init);
}

test("readiness returns a non-cacheable 503 when MongoDB is disconnected", async (t) => {
  const response = await call(t, "/api/ready");
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("retry-after"), "5");
  assert.deepEqual(await response.json(), { status: "not_ready" });
});

test("readiness returns 200 when the MongoDB connection is established", async (t) => {
  Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
  t.after(() => { delete mongoose.connection.readyState; });
  const response = await call(t, "/api/ready");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("retry-after"), null);
  assert.deepEqual(await response.json(), { status: "ready" });
});

test("probe endpoints support HEAD and reject unsupported methods with Allow", async (t) => {
  const head = await call(t, "/api/health", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  const post = await call(t, "/api/ready", { method: "POST" });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET, HEAD");
  assert.deepEqual(await post.json(), { message: "Method not allowed" });
});

test("unsupported JSON body encoding is reported as a JSON 415", async (t) => {
  const response = await call(t, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json", "content-encoding": "unsupported" },
    body: "{}",
  });
  assert.equal(response.status, 415);
  assert.deepEqual(await response.json(), { message: "Unsupported request body encoding or charset" });
});

test("invalid compressed body responds as JSON without exposing parser internals", async (t) => {
  const response = await call(t, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json", "content-encoding": "gzip" },
    body: "not valid gzip",
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { message: "Request could not be processed" });
});
