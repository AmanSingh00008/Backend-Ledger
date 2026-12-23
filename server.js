require("dotenv").config({ quiet: true });
const connectDB = require("./src/config/db");
const app = require("./src/app");
const mongoose = require("mongoose");
const { installShutdown } = require("./src/utils/shutdown");
const { listen } = require("./src/utils/listen");
const { databaseOptions } = require("./src/config/dbOptions");
const { readStartupConfig } = require("./src/config/startup");

async function start() {
  const { uri, port } = readStartupConfig();

  const options = databaseOptions();
  try {
    await connectDB(uri, options);
  } catch {
    throw new Error("Could not connect to MongoDB");
  }

  try {
    const server = await listen(app, port);
    installShutdown(server, () => mongoose.disconnect());
  } catch {
    throw new Error(`Could not listen on port ${port}`);
  }
  console.log(`Server is running on port ${port}`);
}

start().catch(async (error) => {
  console.error(error.message);
  process.exitCode = 1;
  await mongoose.disconnect().catch(() => {});
});
