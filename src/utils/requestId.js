const { randomUUID } = require("node:crypto");

// Generate an ID rather than trusting a client-supplied value in server logs.
function requestId(req, res, next) {
  req.requestId = randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
}
module.exports = { requestId };
