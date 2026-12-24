const { test } = require("node:test");
const assert = require("node:assert/strict");
const { describeHttpError } = require("../src/utils/httpError");

test("known parser error types map to clear statuses", () => {
  for (const [type, status] of [
    ["entity.parse.failed", 400], ["entity.too.large", 413], ["request.aborted", 400],
    ["request.size.invalid", 400], ["encoding.unsupported", 415],
    ["charset.unsupported", 415], ["parameters.too.many", 413],
  ]) assert.equal(describeHttpError({ type }).status, status);
});
test("unrecognized 4xx errors keep their status but redact internal text", () => {
  assert.deepEqual(describeHttpError({ status: 422, message: "private payload" }), {
    status: 422, message: "Request could not be processed",
  });
});
test("malformed and server errors cannot expose raw messages", () => {
  for (const error of [null, undefined, { status: 503, stack: "secret" }, { status: 200 }, { status: 400.5 }, { type: "constructor" }]) {
    assert.deepEqual(describeHttpError(error), { status: 500, message: "Internal server error" });
  }
});

test("statusCode-only client errors preserve status without leaking details", () => {
  assert.deepEqual(describeHttpError({ statusCode: 429, message: "private details" }), { status: 429, message: "Request could not be processed" });
  assert.equal(describeHttpError({ statusCode: 503 }).status, 500);
  assert.equal(describeHttpError({ status: 422, statusCode: 429 }).status, 422);
});
