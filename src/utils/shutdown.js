// Stop accepting new requests, allow active requests to finish, then disconnect.
function installShutdown(server, disconnect, options = {}) {
  const { timeoutMs = 10000, signals = process, onFailure = () => { process.exitCode = 1; } } = options;
  let pending;
  function shutdown() {
    if (pending) return pending;
    pending = (async () => {
      const timer = setTimeout(() => {
        server.closeAllConnections?.();
      }, timeoutMs);
      timer.unref?.();
      try {
        await new Promise((resolve, reject) => {
          server.close(error => error && error.code !== "ERR_SERVER_NOT_RUNNING" ? reject(error) : resolve());
          // On runtimes that do not drain idle keep-alive sockets automatically,
          // close them after stopping acceptance; active responses still drain.
          server.closeIdleConnections?.();
        });
      } catch (error) {
        onFailure(error);
      } finally {
        clearTimeout(timer);
        try { await disconnect(); } catch (error) { onFailure(error); }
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
