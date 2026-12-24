const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createServer } = require("node:http");
const { configureHttpServer } = require("../src/utils/httpServer");

test("HTTP receive timeouts are explicit and consistent", () => {
  const server = createServer();
  assert.equal(configureHttpServer(server), server);
  assert.equal(server.headersTimeout, 15000);
  assert.equal(server.requestTimeout, 120000);
  assert.equal(server.keepAliveTimeout, 5000);
  assert.equal(server.maxRequestsPerSocket, 1000);
  assert.ok(server.headersTimeout < server.requestTimeout);
});
