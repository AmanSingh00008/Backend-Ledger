const mongoose = require("mongoose");
const { databaseOptions } = require("./dbOptions");

module.exports = function connectDB(uri, options = databaseOptions()) {
  return mongoose.connect(uri, options);
};
