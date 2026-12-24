const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter, once } = require("node:events");
const http = require("node:http");
const { installShutdown } = require("../src/utils/shutdown");
test("shutdown stops a real listener, closes its database once, and removes handlers", async () => {
  const server = http.createServer((_req, res) => res.end("ok")).listen(0, "127.0.0.1");
  await once(server, "listening");
  const signals = new EventEmitter();
  let disconnects = 0;
  const close = installShutdown(server, async () => { disconnects++; assert.equal(server.listening, false); }, { signals });
  const first = close();
  assert.equal(close(), first);
  await first;
  assert.equal(disconnects, 1);
  assert.equal(signals.listenerCount("SIGINT"), 0);
  assert.equal(signals.listenerCount("SIGTERM"), 0);
});
test("shutdown reports failures and still attempts to disconnect", async () => {
  const failures = [];
  const server = { close: cb => cb(new Error("close failed")) };
  const signals = new EventEmitter();
  const close = installShutdown(server, async () => { throw new Error("database failed"); }, { signals, onFailure: e => failures.push(e.message) });
  await close();
  assert.deepEqual(failures, ["close failed", "database failed"]);
});

test("shutdown of an already closed HTTP server still disconnects without a false failure", async () => {
  const server = http.createServer();
  const failures = [];
  let calls = 0;
  const signals = new EventEmitter();
  const close = installShutdown(server, async () => { calls++; }, { signals, onFailure: error => failures.push(error.code) });
  await close();
  assert.equal(calls, 1);
  assert.deepEqual(failures, []);
  assert.equal(signals.listenerCount("SIGINT"), 0);
});

test("shutdown closes idle connections only after listener close begins", async () => {
  const events = [];
  let finish;
  const server = { close(cb) { events.push("close"); finish = cb; }, closeIdleConnections() { events.push("idle"); } };
  const shutdown = installShutdown(server, async () => { events.push("disconnect"); }, { signals: new EventEmitter() });
  const pending = shutdown();
  assert.deepEqual(events, ["close", "idle"]);
  finish();
  await pending;
  assert.deepEqual(events, ["close", "idle", "disconnect"]);
});
