const assert = require("node:assert/strict");
const { test } = require("node:test");
const User = require("../src/models/user.model");

test("saving a user hashes the password and supports password verification", async (t) => {
  const password = "test-password-only";
  const insert = t.mock.method(User.collection, "insertOne", async (record) => {
    assert.notEqual(record.password, password);
    return { acknowledged: true, insertedId: record._id };
  });
  const user = await new User({
    username: "example-user",
    email: "user@example.test",
    password,
  }).save();
  assert.equal(insert.mock.callCount(), 1);
  assert.equal(await user.comparePassword(password), true);
  assert.equal(await user.comparePassword("different"), false);
});
