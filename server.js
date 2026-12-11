require("dotenv").config({ quiet: true });
const connectDB = require("./src/config/db");
const app = require("./src/app");

async function start() {
  const { MONGO_URI, JWT_SECRET, PORT = "3000" } = process.env;
  for (const [name, value] of Object.entries({ MONGO_URI, JWT_SECRET })) {
    if (!value?.trim()) throw new Error(`Missing required setting: ${name}`);
  }

  const port = Number(PORT);
  if (!/^\d+$/.test(PORT) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }

  try {
    await connectDB(MONGO_URI);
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
