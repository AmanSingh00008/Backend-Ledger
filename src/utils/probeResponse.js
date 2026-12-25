// Bypass Express conditional-freshness handling: a probe always reports current state.
function sendProbeJson(res, status, body) {
  const json = JSON.stringify(body);
  return res.status(status)
    .set("Cache-Control", "no-store")
    .set("Content-Type", "application/json; charset=utf-8")
    .set("Content-Length", String(Buffer.byteLength(json)))
    .end(json);
}
module.exports = { sendProbeJson };
