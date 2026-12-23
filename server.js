require("dotenv").config({ quiet: true });
const connectDB = require("./src/config/db");
const app = require("./src/app");
const { readStartupConfig } = require("./src/config/startup");

async function start() {
  const { uri, port } = readStartupConfig();

  try {
    await connectDB(uri);
  } catch {
    throw new Error("Could not connect to MongoDB");
  }

  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
