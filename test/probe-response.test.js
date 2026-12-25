const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const { test } = require("node:test");
const { sendProbeJson } = require("../src/utils/probeResponse");
const express = require("express");

test("probe response ignores validators and preserves current GET and HEAD status", async t => {
  const app = express();
  let ready = true;
  app.get("/ready", (_req, res) => sendProbeJson(res, ready ? 200 : 503, { status: ready ? "ready" : "not_ready" }));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, "listening");

  // Use raw HTTP so the client doesn't add Cache-Control: no-cache by default.
  function read(method, headers = {}) {
    return new Promise((resolve, reject) => {
      const req = http.request({ host: "127.0.0.1", port: server.address().port, path: "/ready", method, headers }, res => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", chunk => { body += chunk; });
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
        res.on("error", reject);
      });
      req.on("error", reject);
      req.end();
    });
  }

  const first = await read("GET", { "If-None-Match": "*" });
  assert.equal(first.status, 200);
  assert.equal(first.headers["cache-control"], "no-store");
  assert.equal(first.headers["content-type"], "application/json; charset=utf-8");
  assert.equal(first.headers["etag"], undefined);
  assert.deepEqual(JSON.parse(first.body), { status: "ready" });
  assert.equal(Number(first.headers["content-length"]), Buffer.byteLength(first.body));
  const head = await read("HEAD", { "If-None-Match": "*" });
  assert.equal(head.status, 200);
  assert.equal(head.headers["content-length"], first.headers["content-length"]);
  assert.equal(head.body, "");
  ready = false;
  const failed = await read("GET", { "If-None-Match": "*" });
  assert.equal(failed.status, 503);
  assert.deepEqual(JSON.parse(failed.body), { status: "not_ready" });
});
