const { test } = require("node:test");
const assert = require("node:assert/strict");
const { databaseOptions } = require("../src/config/dbOptions");
test("database startup waits a bounded duration by default", () => {
  assert.deepEqual(databaseOptions(undefined), { serverSelectionTimeoutMS: 8000 });
});
test("database timeout can be explicitly configured within documented bounds", () => {
  assert.equal(databaseOptions("1000").serverSelectionTimeoutMS, 1000);
  assert.equal(databaseOptions("60000").serverSelectionTimeoutMS, 60000);
});
test("database timeout rejects invalid and unbounded values", () => {
  for (const invalid of ["", "0", "999", "60001", "Infinity", "1e4", "8000.5"]) {
    assert.throws(() => databaseOptions(invalid), /MONGO_CONNECT_TIMEOUT_MS/);
  }
});
