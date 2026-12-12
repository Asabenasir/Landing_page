
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createTurnstileVerifier } = require('../src/services/turnstile.service');

const config = {
  turnstileSecretKey: 'test-secret-key',
  turnstileExpectedHostname: 'example.com',
  turnstileExpectedAction: 'contact',
};

function mockResponse(payload, { ok = true } = {}) {
  return {
    ok,
    json: async () => payload,
  };
}

test('valid Turnstile verification accepts matching hostname and action', async () => {
  let capturedRequest;

  const verify = createTurnstileVerifier(
    config,
    async (url, options) => {
      capturedRequest = { url, options };

      return mockResponse({
        success: true,
        hostname: 'example.com',
        action: 'contact',
      });
    }
  );

  const result = await verify('valid-test-token', '203.0.113.10');

  assert.equal(result, true);
  assert.equal(
    capturedRequest.url,
    'https://challenges.cloudflare.com/turnstile/v0/siteverify'
  );
  assert.equal(capturedRequest.options.method, 'POST');

  const form = new URLSearchParams(capturedRequest.options.body);

  assert.equal(form.get('secret'), 'test-secret-key');
  assert.equal(form.get('response'), 'valid-test-token');
  assert.equal(form.has('remoteip'), false);
});

test('unsuccessful Turnstile verification is rejected', async () => {
  const verify = createTurnstileVerifier(config, async () =>
    mockResponse({ success: false })
  );

  assert.equal(await verify('invalid-token'), false);
});

test('hostname mismatch is rejected', async () => {
  const verify = createTurnstileVerifier(config, async () =>
    mockResponse({
      success: true,
      hostname: 'malicious.example',
      action: 'contact',
    })
  );

  assert.equal(await verify('test-token'), false);
});

test('action mismatch is rejected', async () => {
  const verify = createTurnstileVerifier(config, async () =>
    mockResponse({
      success: true,
      hostname: 'example.com',
      action: 'another-action',
    })
  );

  assert.equal(await verify('test-token'), false);
});

test('network failures return a safe verification error', async () => {
  const verify = createTurnstileVerifier(config, async () => {
    throw new Error('Private network error');
  });

  await assert.rejects(
    () => verify('test-token'),
    (error) => {
      assert.equal(error.code, 'BOT_VERIFICATION_UNAVAILABLE');
      assert.equal(error.message, 'BOT_VERIFICATION_UNAVAILABLE');
      return true;
    }
  );
});

test('unsuccessful provider HTTP responses are rejected safely', async () => {
  const verify = createTurnstileVerifier(config, async () =>
    mockResponse({}, { ok: false })
  );

  await assert.rejects(
    () => verify('test-token'),
    (error) => error.code === 'BOT_VERIFICATION_UNAVAILABLE'
  );
});

test('invalid provider JSON responses are rejected safely', async () => {
  const verify = createTurnstileVerifier(config, async () => ({
    ok: true,
    json: async () => {
      throw new Error('Invalid provider response');
    },
  }));

  await assert.rejects(
    () => verify('test-token'),
    (error) => error.code === 'BOT_VERIFICATION_UNAVAILABLE'
  );
});


test('verifier cannot be created without an expected hostname', () => {
  assert.throws(
    () => createTurnstileVerifier({
      ...config,
      turnstileExpectedHostname: '',
    }),
    /TURNSTILE_EXPECTED_HOSTNAME/
  );
});

test('verifier cannot be created without an expected action', () => {
  assert.throws(
    () => createTurnstileVerifier({
      ...config,
      turnstileExpectedAction: '',
    }),
    /TURNSTILE_EXPECTED_ACTION/
  );
});

test('malformed provider JSON objects are rejected safely', async () => {
  const verify = createTurnstileVerifier(config, async () =>
    mockResponse(null)
  );

  await assert.rejects(
    () => verify('test-token'),
    (error) => {
      assert.equal(error.code, 'BOT_VERIFICATION_UNAVAILABLE');
      assert.equal(error.message, 'BOT_VERIFICATION_UNAVAILABLE');
      return true;
    }
  );
});
