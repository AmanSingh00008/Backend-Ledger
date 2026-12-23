const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { readdirSync } = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const name = path.join(dir, entry.name);
    return entry.isDirectory() ? sources(name) : entry.name.endsWith(".js") ? [name] : [];
  });
}
test("every server source parses according to Node's module rules", () => {
  const files = [path.join(root, "server.js"), ...sources(path.join(root, "src"))];
  for (const file of files) {
    const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8", timeout: 5000 });
    assert.ifError(result.error);
    assert.equal(result.status, 0, `${path.relative(root, file)}: ${result.stderr}`);
  }
});
