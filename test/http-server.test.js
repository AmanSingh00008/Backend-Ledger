const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createServer } = require("node:http");
const { configureHttpServer } = require("../src/utils/httpServer");

test("HTTP receive timeouts are explicit and consistent", () => {
  const server = createServer();
  assert.equal(configureHttpServer(server), server);
  assert.equal(server.headersTimeout, 15000);
  assert.equal(server.connectionsCheckingInterval, 1000);
  assert.equal(server.requestTimeout, 120000);
  assert.equal(server.keepAliveTimeout, 5000);
  assert.equal(server.maxRequestsPerSocket, 1000);
  assert.ok(server.headersTimeout < server.requestTimeout);
});

const { connect } = require("node:net");
const { once } = require("node:events");

test("an incomplete header is rejected by the configured transport sweep", { timeout: 6000 }, async (t) => {
  let handled = 0;
  const server = createServer((_req, res) => {
    handled += 1;
    res.end("unexpected");
  });
  server.listen(0, "127.0.0.1");
  // The application configures its returned listening server synchronously.
  configureHttpServer(server);
  // Shorten the deadline to test the real connection sweep without a 15s wait.
  server.headersTimeout = 40;
  t.after(() => {
    server.closeAllConnections();
    return new Promise((resolve) => server.close(resolve));
  });
  await once(server, "listening");
  const client = connect(server.address().port, "127.0.0.1");
  t.after(() => client.destroy());
  await once(client, "connect");
  const chunks = [];
  client.on("data", (chunk) => chunks.push(chunk));
  const closed = once(client, "close");
  client.write("GET / HTTP/1.1\r\nHost: localhost\r\nX-Partial:");
  await closed;
  assert.match(Buffer.concat(chunks).toString(), /^HTTP\/1\.1 408 Request Timeout/);
  assert.equal(handled, 0);
});
