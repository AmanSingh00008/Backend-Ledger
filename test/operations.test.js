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
  assert.deepEqual(await response.json(), { status: "not_ready" });
});

test("readiness returns 200 when the MongoDB connection is established", async (t) => {
  Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
  t.after(() => { delete mongoose.connection.readyState; });
  const response = await call(t, "/api/ready");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ready" });
});
