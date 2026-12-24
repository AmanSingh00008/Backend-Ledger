const { performance } = require("node:perf_hooks");
function createResponseTiming({ now = () => performance.now(), log = console.warn, slowMs = 1000 } = {}) {
  return (req, res, next) => {
    const start = now();
    let done = false;
    function complete(aborted) {
      if (done) return;
      done = true;
      res.off("finish", onFinish);
      res.off("close", onClose);
      const durationMs = Math.max(0, Math.round(now() - start));
      if (!aborted && durationMs < slowMs) return;
      // Never include URLs, headers, cookies or request bodies.
      try { log(JSON.stringify({
        event: aborted ? "request_aborted" : "request_slow",
        requestId: req.requestId,
        durationMs,
        ...(aborted ? {} : { status: res.statusCode }),
      })); } catch { /* Diagnostic sink failures must not interrupt request completion. */ }
    }
    function onFinish() { complete(false); }
    function onClose() { complete(!res.writableFinished); }
    res.once("finish", onFinish);
    res.once("close", onClose);
    next();
  };
}

module.exports = { createResponseTiming };
