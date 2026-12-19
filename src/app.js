const express = require("express");
const cookieParser = require("cookie-parser");

const authRouter = require("./routes/auth.routes.js");
const app = express();
app.get("/api/health", (_req, res) => {
  res.set("Cache-Control", "no-store").json({ status: "ok" });
});
app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRouter);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

module.exports = app;
