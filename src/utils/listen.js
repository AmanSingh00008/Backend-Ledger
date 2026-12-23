const { configureHttpServer } = require("./httpServer");

// Resolve only once the HTTP listener is available; reject bind errors cleanly.
function listen(app, port) {
  return new Promise((resolve, reject) => {
    const server = configureHttpServer(app.listen(port));
    const onError = (error) => {
      server.off("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.off("error", onError);
      resolve(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
  });
}
module.exports = { listen };
