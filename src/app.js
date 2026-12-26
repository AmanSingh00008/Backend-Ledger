const { logRequestFailure, closeFailedResponse } = require("./utils/requestFailure");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

const authRouter = require("./routes/auth.routes.js");
const { createResponseTiming } = require("./utils/responseTiming");
const { requestId } = require("./utils/requestId");
const { apiHeaders } = require("./utils/apiHeaders");
const { describeHttpError } = require("./utils/httpError");
const { sendProbeJson } = require("./utils/probeResponse");
const app = express();
app.disable("x-powered-by");
app.use(apiHeaders);
app.use(requestId);
app.use(createResponseTiming());
app.get("/api/health", (_req, res) => {
  sendProbeJson(res, 200, { status: "ok" });
});
app.get("/api/ready", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  if (!connected) res.set("Retry-After", "5");
  sendProbeJson(res, connected ? 200 : 503, { status: connected ? "ready" : "not_ready" });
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
  if (res.headersSent) return closeFailedResponse(_req, res);
  const { status, message } = describeHttpError(error);
  if (status === 500) {
    logRequestFailure(_req.requestId);
  }
  return res.status(status).json({ message });
});

module.exports = app;
