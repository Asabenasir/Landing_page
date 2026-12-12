
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { loadConfig } = require('../src/config/env');

const developmentEnv = {
  NODE_ENV: 'development',
  PORT: '6060',
  ALLOWED_ORIGINS: 'http://localhost:4321,http://127.0.0.1:4321',
  TRUST_PROXY_HOPS: '0',
  TURNSTILE_SECRET_KEY: 'local-turnstile-secret',
  TURNSTILE_EXPECTED_HOSTNAME: 'localhost',
  TURNSTILE_EXPECTED_ACTION: 'contact',
  RESEND_API_KEY: 're_local_test_key',
  EMAIL_FROM: 'Website Enquiries <website@example.com>',
  EMAIL_TO: 'owner@example.com',
  RATE_LIMIT_WINDOW_MS: '900000',
  RATE_LIMIT_MAX: '5',
};

function productionEnv(overrides = {}) {
  return {
    ...developmentEnv,
    NODE_ENV: 'production',
    ALLOWED_ORIGINS: 'https://www.asaben.dev',
    TURNSTILE_SECRET_KEY: '0xabcdef0123456789',
    TURNSTILE_EXPECTED_HOSTNAME: 'www.asaben.dev',
    RESEND_API_KEY: 're_abcdef0123456789',
    EMAIL_FROM: 'Asabe Nasir <website@asaben.dev>',
    EMAIL_TO: 'enquiries@asaben.dev',
    ...overrides,
  };
}

test('loads valid local configuration with port 6060', () => {
  const config = loadConfig(developmentEnv);

  assert.equal(config.port, 6060);
  assert.equal(config.nodeEnv, 'development');
  assert.equal(config.allowedOrigins.length, 2);
});

test('preserves HTTP localhost origins in development', () => {
  const config = loadConfig(developmentEnv);

  assert.ok(
    config.allowedOrigins.includes('http://localhost:4321')
  );
});

test('production requires an expected Turnstile hostname', () => {
  const env = productionEnv({
    TURNSTILE_EXPECTED_HOSTNAME: '',
  });

  assert.throws(
    () => loadConfig(env),
    /TURNSTILE_EXPECTED_HOSTNAME/
  );
});

test('production rejects localhost Turnstile hostnames', () => {
  const env = productionEnv({
    TURNSTILE_EXPECTED_HOSTNAME: 'localhost',
  });

  assert.throws(
    () => loadConfig(env),
    /TURNSTILE_EXPECTED_HOSTNAME/
  );
});

test('production requires HTTPS browser origins', () => {
  const env = productionEnv({
    ALLOWED_ORIGINS: 'http://www.asaben.dev',
  });

  assert.throws(
    () => loadConfig(env),
    /HTTPS/
  );
});

test('production rejects placeholder provider credentials', () => {
  const invalidTurnstile = productionEnv({
    TURNSTILE_SECRET_KEY: 'replace-with-local-test-secret',
  });

  const invalidResend = productionEnv({
    RESEND_API_KEY: 'replace-with-local-test-key',
  });

  assert.throws(
    () => loadConfig(invalidTurnstile),
    /TURNSTILE_SECRET_KEY/
  );

  assert.throws(
    () => loadConfig(invalidResend),
    /RESEND_API_KEY/
  );
});

test('production rejects example.com email addresses', () => {
  const env = productionEnv({
    EMAIL_FROM: 'Website <website@example.com>',
  });

  assert.throws(
    () => loadConfig(env),
    /EMAIL_FROM/
  );
});

test('configuration rejects malformed notification email addresses', () => {
  const env = {
    ...developmentEnv,
    EMAIL_TO: 'not-a-valid-email',
  };

  assert.throws(
    () => loadConfig(env),
    /EMAIL_TO/
  );
});

test('configuration rejects ports greater than 65535', () => {
  const env = {
    ...developmentEnv,
    PORT: '65536',
  };

  assert.throws(
    () => loadConfig(env),
    /PORT/
  );
});
