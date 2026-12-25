// Stop accepting new requests, allow active requests to finish, then disconnect.
function installShutdown(server, disconnect, options = {}) {
  const { timeoutMs = 10000, signals = process, onFailure = () => { process.exitCode = 1; } } = options;
  let pending;
  function reportFailure(error) {
    try { onFailure(error); } catch { process.exitCode = 1; }
  }
  function shutdown() {
    if (pending) return pending;
    pending = (async () => {
      const timer = setTimeout(() => {
        try { server.closeAllConnections?.(); } catch (error) { reportFailure(error); }
      }, timeoutMs);
      timer.unref?.();
      try {
        await new Promise((resolve, reject) => {
          server.close(error => error && error.code !== "ERR_SERVER_NOT_RUNNING" ? reject(error) : resolve());
          // On runtimes that do not drain idle keep-alive sockets automatically,
          // close them after stopping acceptance; active responses still drain.
          // If idle cleanup fails, keep waiting for the actual close callback.
          try { server.closeIdleConnections?.(); } catch (error) { reportFailure(error); }
        });
      } catch (error) {
        reportFailure(error);
      } finally {
        clearTimeout(timer);
        try { await disconnect(); } catch (error) { reportFailure(error); }
        signals.off("SIGINT", shutdown);
        signals.off("SIGTERM", shutdown);
      }
    })();
    return pending;
  }
  signals.on("SIGINT", shutdown);
  signals.on("SIGTERM", shutdown);
  return shutdown;
}
module.exports = { installShutdown };
