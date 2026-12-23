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
