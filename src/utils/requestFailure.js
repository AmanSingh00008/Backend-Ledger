// A broken diagnostics sink must never prevent the JSON error response.
function logRequestFailure(requestId, log = console.error) {
  try { log(JSON.stringify({ event: "request_failed", requestId })); }
  catch { /* Preserve the request's original failure response. */ }
}
module.exports = { logRequestFailure };
