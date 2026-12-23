// Never cache responses from this account API, including validation errors.
function apiHeaders(_req, res, next) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
}
module.exports = { apiHeaders };
