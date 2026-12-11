const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { test } = require("node:test");
const path = require("node:path");
const os = require("node:os");

const entry = path.join(__dirname, "..", "server.js");

test("startup refuses to listen without MongoDB configuration", () => {
  assert.throws(() => execFileSync(process.execPath, [entry], {
    cwd: os.tmpdir(), env: { ...process.env, MONGO_URI: "" }, stdio: "pipe",
    timeout: 5000,
  }), (error) => {
    assert.equal(error.status, 1);
    assert.match(error.stderr.toString(), /Missing required setting: MONGO_URI/);
    assert.doesNotMatch(error.stdout.toString(), /Server is running/);
    return true;
  });
});
