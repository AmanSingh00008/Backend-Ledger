function configureHttpServer(server) {
  // Bound header and body receive time without timing out response generation.
  server.headersTimeout = 15_000;
  server.requestTimeout = 120_000;
  server.keepAliveTimeout = 5_000;
  // Rotate long-lived connections without changing the current response.
  server.maxRequestsPerSocket = 1000;
  return server;
}
module.exports = { configureHttpServer };
