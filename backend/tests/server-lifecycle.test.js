
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

const {
  registerGracefulShutdown,
  registerServerErrorHandler,
} = require('../src/server-lifecycle');

class FakeServer extends EventEmitter {
  constructor() {
    super();
    this.closeCalls = 0;
    this.forceCloseCalls = 0;
    this.closeCallback = null;
  }

  close(callback) {
    this.closeCalls += 1;
    this.closeCallback = callback;
  }

  closeAllConnections() {
    this.forceCloseCalls += 1;
  }

  completeClose(error) {
    this.closeCallback?.(error);
  }
}

function createTestEnvironment() {
  const processRef = new EventEmitter();
  processRef.exitCode = 0;

  const timers = [];
  const logs = [];
  const errors = [];

  function setTimeoutFn(callback, delay) {
    const timer = {
      callback,
      delay,
      cleared: false,
      unrefCalled: false,
      unref() {
        this.unrefCalled = true;
      },
    };

    timers.push(timer);
    return timer;
  }

  function clearTimeoutFn(timer) {
    if (timer) timer.cleared = true;
  }

  return {
    processRef,
    timers,
    logs,
    errors,
    setTimeoutFn,
    clearTimeoutFn,
    log: (message) => logs.push(message),
    logError: (message) => errors.push(message),
  };
}

test('SIGINT starts graceful server shutdown', () => {
  const server = new FakeServer();
  const env = createTestEnvironment();

  registerGracefulShutdown(server, env);

  env.processRef.emit('SIGINT');

  assert.equal(server.closeCalls, 1);
  assert.equal(env.timers.length, 1);
  assert.equal(env.timers[0].delay, 10000);
  assert.equal(env.timers[0].unrefCalled, true);
  assert.match(env.logs[0], /SIGINT/);

  server.completeClose();

  assert.equal(env.timers[0].cleared, true);
  assert.equal(
    env.logs.at(-1),
    'HTTP server closed successfully.'
  );
});

test('multiple shutdown signals do not close the server twice', () => {
  const server = new FakeServer();
  const env = createTestEnvironment();

  registerGracefulShutdown(server, env);

  env.processRef.emit('SIGINT');
  env.processRef.emit('SIGTERM');

  assert.equal(server.closeCalls, 1);
  assert.equal(env.timers.length, 1);
});

test('shutdown timeout forces remaining connections to close', () => {
  const server = new FakeServer();
  const env = createTestEnvironment();

  registerGracefulShutdown(server, env);

  env.processRef.emit('SIGTERM');

  env.timers[0].callback();

  assert.equal(server.forceCloseCalls, 1);
  assert.match(env.errors[0], /timed out/);

  server.completeClose();

  assert.equal(env.timers[0].cleared, true);
});

test('server close failure sets a non-zero process exit code', () => {
  const server = new FakeServer();
  const env = createTestEnvironment();

  registerGracefulShutdown(server, env);

  env.processRef.emit('SIGINT');

  server.completeClose(new Error('Private server diagnostic'));

  assert.equal(env.processRef.exitCode, 1);
  assert.equal(env.timers[0].cleared, true);
  assert.doesNotMatch(
    env.errors.join(' '),
    /Private server diagnostic/
  );
});

test('port conflict is reported safely as EADDRINUSE', () => {
  const server = new FakeServer();
  const env = createTestEnvironment();

  registerServerErrorHandler(server, {
    port: 6060,
    processRef: env.processRef,
    logError: env.logError,
  });

  const error = new Error('Private operating system details');
  error.code = 'EADDRINUSE';

  server.emit('error', error);

  assert.equal(env.processRef.exitCode, 1);
  assert.match(env.errors[0], /Port 6060 is already in use/);
  assert.doesNotMatch(
    env.errors[0],
    /Private operating system details/
  );
});

test('unexpected server errors do not expose internal diagnostics', () => {
  const server = new FakeServer();
  const env = createTestEnvironment();

  registerServerErrorHandler(server, {
    port: 6060,
    processRef: env.processRef,
    logError: env.logError,
  });

  server.emit(
    'error',
    new Error('Sensitive internal server diagnostic')
  );

  assert.equal(env.processRef.exitCode, 1);
  assert.match(
  env.errors[0],
  /HTTP server encountered a startup or runtime error/
);
  assert.doesNotMatch(
    env.errors[0],
    /Sensitive internal server diagnostic/
  );
});
