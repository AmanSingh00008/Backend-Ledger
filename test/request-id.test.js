const { test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const { requestId } = require("../src/utils/requestId");
test("responses contain their unique server-generated ID even if a client supplied one", async (t) => {
  const server = http.createServer((req, res) => requestId(req, res, () => {
    res.statusCode = 404;
    res.end(req.requestId);
  })).listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}/example`;
  const first = await fetch(url, { headers: { "X-Request-Id": "client-untrusted-id" } });
  const second = await fetch(url);
  const firstId = first.headers.get("x-request-id");
  assert.match(firstId, /^[0-9a-f-]{36}$/);
  assert.equal(await first.text(), firstId);
  assert.notEqual(firstId, second.headers.get("x-request-id"));
  assert.equal(await second.text(), second.headers.get("x-request-id"));
});
