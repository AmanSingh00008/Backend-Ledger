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

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON" });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }
  return next(error);
});

module.exports = app;
