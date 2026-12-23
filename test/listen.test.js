const { test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { EventEmitter } = require("node:events");
const { listen } = require("../src/utils/listen");

test("listen resolves when a real HTTP server starts and can respond", async (t) => {
  const app = { listen(port) { const s = http.createServer((req, res) => res.end("ok")); return s.listen(port, "127.0.0.1"); } };
  const server = await listen(app, 0);
  t.after(() => new Promise(resolve => server.close(resolve)));
  assert.equal(await (await fetch(`http://127.0.0.1:${server.address().port}`)).text(), "ok");
});
test("listen rejects an occupied port", async (t) => {
  const app = { listen(port) { return http.createServer().listen(port, "127.0.0.1"); } };
  const first = await listen(app, 0);
  t.after(() => new Promise(resolve => first.close(resolve)));
  await assert.rejects(listen(app, first.address().port), { code: "EADDRINUSE" });
});
test("bind failures detach the listening callback", async () => {
  let server = new EventEmitter();
  const promise = listen({ listen: () => server }, 3000);
  server.emit("error", new Error("bind failed"));
  await assert.rejects(promise, /bind failed/);
  assert.equal(server.listenerCount("listening"), 0);
});
