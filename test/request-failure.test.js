const { test } = require("node:test");
const assert = require("node:assert/strict");
const { logRequestFailure } = require("../src/utils/requestFailure");
test("failure diagnostics contain only correlation ID and event name", () => {
  let entry;
  logRequestFailure("test-id", line => { entry = JSON.parse(line); });
  assert.deepEqual(entry, { event: "request_failed", requestId: "test-id" });
});
test("a failed log sink does not interrupt the response path", () => {
  assert.doesNotThrow(() => logRequestFailure("test-id", () => { throw new Error("sink unavailable"); }));
});
