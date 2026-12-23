const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

const authRouter = require("./routes/auth.routes.js");
const { requestId } = require("./utils/requestId");
const { apiHeaders } = require("./utils/apiHeaders");
const app = express();
app.disable("x-powered-by");
app.use(apiHeaders);
app.use(requestId);
app.get("/api/health", (_req, res) => {
  res.set("Cache-Control", "no-store").json({ status: "ok" });
});
app.get("/api/ready", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.set("Cache-Control", "no-store")
    .status(connected ? 200 : 503)
    .json({ status: connected ? "ready" : "not_ready" });
});
app.all(["/api/health", "/api/ready"], (_req, res) => {
  res.set({ Allow: "GET, HEAD", "Cache-Control": "no-store" })
    .status(405).json({ message: "Method not allowed" });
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
  if (error.type === "encoding.unsupported" || error.type === "charset.unsupported") {
    return res.status(415).json({ message: "Unsupported request body encoding or charset" });
  }
  const status = error.status;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return res.status(status).json({ message: "Request could not be processed" });
  }
  console.error(JSON.stringify({ event: "request_failed", requestId: _req.requestId }));
  return res.status(500).json({ message: "Internal server error" });
});

module.exports = app;
