const { test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const { apiHeaders } = require("../src/utils/apiHeaders");
test("account and error responses use no-store and nosniff", async (t) => {
  const server = http.createServer((req, res) => apiHeaders(req, res, () => {
    res.statusCode = req.url === "/missing" ? 404 : 200;
    res.setHeader("content-type", "application/json");
    res.end("{}");
  })).listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, "listening");
  for (const path of ["/account", "/missing"]) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.status, path === "/missing" ? 404 : 200);
  }
});
