'use strict';

const { loadConfig } = require('./config/env');
const { createApp } = require('./app');
const { createTurnstileVerifier } = require('./services/turnstile.service');
const { createEmailSender } = require('./services/email.service');

const {
  registerGracefulShutdown,
  registerServerErrorHandler,
} = require('./server-lifecycle');

function startServer({
  env = process.env,
  processRef = process,
} = {}) {
  const config = loadConfig(env);

  const app = createApp({
    config,
    verifyTurnstile: createTurnstileVerifier(config),
    sendNotification: createEmailSender(config),
  });

  // Bind to all network interfaces for Render.
  const server = app.listen(config.port, '0.0.0.0', () => {
    processRef.stdout.write(
      `Contact API listening on port ${config.port}\n`
    );
  });

  registerServerErrorHandler(server, {
    port: config.port,
    processRef,
  });

  registerGracefulShutdown(server, {
    processRef,
    timeoutMs: 10000,
  });

  return server;
}

if (require.main === module) {
  try {
    startServer();
  } catch (error) {
    process.stderr.write(`Startup failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { startServer };