
'use strict';

function registerGracefulShutdown(server, options = {}) {
  const {
    processRef = process,
    timeoutMs = 10000,
    setTimeoutFn = setTimeout,
    clearTimeoutFn = clearTimeout,
    log = (message) => processRef.stdout?.write?.(`${message}\n`),
    logError = (message) => processRef.stderr?.write?.(`${message}\n`),
  } = options;

  if (!server || typeof server.close !== 'function') {
    throw new TypeError('A valid HTTP server is required.');
  }

  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError('Shutdown timeout must be a positive integer.');
  }

  if (
    typeof processRef.on !== 'function' ||
    typeof setTimeoutFn !== 'function' ||
    typeof clearTimeoutFn !== 'function'
  ) {
    throw new TypeError('Invalid server lifecycle dependencies.');
  }

  let shuttingDown = false;

  function shutdown(signal) {
    if (shuttingDown) return;

    shuttingDown = true;

    log(`Received ${signal}; closing HTTP server.`);

    const forceCloseTimer = setTimeoutFn(() => {
      logError(
        'Graceful shutdown timed out; closing remaining connections.'
      );

      // Node's HTTP server supports this method.
      // It is only used after the graceful shutdown deadline.
      server.closeAllConnections?.();
    }, timeoutMs);

    forceCloseTimer?.unref?.();

    try {
      server.close((error) => {
        clearTimeoutFn(forceCloseTimer);

        if (error) {
          logError('HTTP server shutdown failed.');
          processRef.exitCode = 1;
          return;
        }

        log('HTTP server closed successfully.');
      });
    } catch {
      clearTimeoutFn(forceCloseTimer);
      logError('HTTP server shutdown failed.');
      processRef.exitCode = 1;
    }
  }

  processRef.on('SIGINT', () => shutdown('SIGINT'));
  processRef.on('SIGTERM', () => shutdown('SIGTERM'));

  return shutdown;
}

function registerServerErrorHandler(server, options = {}) {
  const {
    port,
    processRef = process,
    logError = (message) => processRef.stderr?.write?.(`${message}\n`),
  } = options;

  if (!server || typeof server.on !== 'function') {
    throw new TypeError('A valid HTTP server is required.');
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new TypeError('A valid server port is required.');
  }

  function handleServerError(error) {
    if (error?.code === 'EADDRINUSE') {
      logError(
        `Port ${port} is already in use. Stop the conflicting application or configure another PORT.`
      );
    } else {
      logError('The HTTP server encountered a startup or runtime error.');
    }

    processRef.exitCode = 1;
  }

  server.on('error', handleServerError);

  return handleServerError;
}

module.exports = {
  registerGracefulShutdown,
  registerServerErrorHandler,
};
