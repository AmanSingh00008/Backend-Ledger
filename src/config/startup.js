function readStartupConfig(env = process.env) {
  const { MONGO_URI, JWT_SECRET, PORT = "3000" } = env;
  for (const [name, value] of Object.entries({ MONGO_URI, JWT_SECRET })) {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`Missing required setting: ${name}`);
    }
  }
  const port = Number(PORT);
  if (!/^\d+$/.test(PORT) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }
  return { uri: MONGO_URI, port };
}
module.exports = { readStartupConfig };
