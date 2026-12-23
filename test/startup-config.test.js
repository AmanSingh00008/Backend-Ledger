const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readStartupConfig } = require("../src/config/startup");

const configured = { MONGO_URI: "mongodb://localhost/example", JWT_SECRET: "test-only" };
test("explicit startup configuration uses numeric port and does not return secrets", () => {
  assert.deepEqual(readStartupConfig(configured), { uri: configured.MONGO_URI, port: 3000 });
  assert.equal(readStartupConfig({ ...configured, PORT: "65535" }).port, 65535);
});
test("missing and blank required settings have field-specific error messages", () => {
  for (const key of ["MONGO_URI", "JWT_SECRET"]) {
    assert.throws(() => readStartupConfig({ ...configured, [key]: " " }), new RegExp(key));
    assert.throws(() => readStartupConfig({ ...configured, [key]: undefined }), new RegExp(key));
  }
});
test("invalid ports fail before connection parameters are returned", () => {
  for (const PORT of ["", "0", "-1", "3e3", "1.5", "65536", " 3000 "]) {
    assert.throws(() => readStartupConfig({ ...configured, PORT }), /PORT must be an integer/);
  }
});
