const assert = require("node:assert/strict");
const { test } = require("node:test");
const { EventEmitter, once } = require("node:events");
const http = require("node:http");
const express = require("express");
const { createResponseTiming } = require("../src/utils/responseTiming.js");
const { requestId } = require("../src/utils/requestId.js");

// Use a real HTTP connection so finish/close ordering and response headers
// are verified, not simulated EventEmitter behavior.
test("HTTP diagnostics correlate completed and interrupted requests without exposing request data", { timeout: 4000 }, async t => {
  const events = new EventEmitter();
  const logs = [];
  let time = 0;
  const app = express();
  app.use(requestId);
  app.use(createResponseTiming({
    now: () => time,
    log: entry => { logs.push(JSON.parse(entry)); events.emit("logged"); }
  }));
  app.get("/slow", (_req, res) => { time += 1200; res.status(201).end("ok"); });
  app.get("/interrupt", (_req, res) => {
    res.write("partial");
  });
  const server = app.listen(0, "127.0.0.1");
  t.after(() => { server.closeAllConnections(); server.close(); });
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  const headers = { Cookie: "token=private", "X-Request-Id": "client-supplied" };
  const slow = await fetch(`${base}/slow?session=private`, { headers });
  assert.equal(slow.status, 201);
  assert.equal(await slow.text(), "ok");
  const slowId = slow.headers.get("x-request-id");
  assert.match(slowId, /^[a-f0-9-]{36}$/);
  assert.notEqual(slowId, "client-supplied");
  assert.deepEqual(logs, [{ event:"request_slow", requestId:slowId, durationMs:1200, status:201 }]);

  // Observe the generated ID on a partially written response, then destroy
  // the client connection. The server must emit exactly one aborted event.
  const logged = once(events, "logged");
  const responseId = await new Promise((resolve, reject) => {
    const req = http.get(`${base}/interrupt?session=private`, { headers }, response => {
      const id = response.headers["x-request-id"];
      response.destroy();
      resolve(id);
    });
    req.on("error", reject);
  });
  await logged;
  assert.notEqual(responseId, slowId);
  assert.match(responseId, /^[a-f0-9-]{36}$/);
  assert.deepEqual(logs, [
    { event:"request_slow", requestId:slowId, durationMs:1200, status:201 },
    { event:"request_aborted", requestId:responseId, durationMs:0 }
  ]);
});
