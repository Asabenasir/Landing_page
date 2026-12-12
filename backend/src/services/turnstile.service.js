
'use strict';

const SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

const VERIFICATION_TIMEOUT_MS = 5000;

function createUnavailableError() {
  const error = new Error('BOT_VERIFICATION_UNAVAILABLE');
  error.code = 'BOT_VERIFICATION_UNAVAILABLE';
  return error;
}

function createTurnstileVerifier(config, fetchImpl = fetch) {
  if (!config || typeof config !== 'object') {
    throw new TypeError('Turnstile configuration is required.');
  }

  const secret = String(config.turnstileSecretKey || '').trim();
  const expectedHostname = String(
    config.turnstileExpectedHostname || ''
  ).trim().toLowerCase();
  const expectedAction = String(
    config.turnstileExpectedAction || ''
  ).trim();

  if (!secret) {
    throw new Error('TURNSTILE_SECRET_KEY is required.');
  }

  if (!expectedHostname) {
    throw new Error('TURNSTILE_EXPECTED_HOSTNAME is required.');
  }

  if (!expectedAction) {
    throw new Error('TURNSTILE_EXPECTED_ACTION is required.');
  }

  if (typeof fetchImpl !== 'function') {
    throw new TypeError('A valid fetch implementation is required.');
  }

  return async function verifyTurnstile(token, remoteIp) {
    if (typeof token !== 'string' || !token.trim()) {
      return false;
    }

    const form = new URLSearchParams({
      secret,
      response: token.trim(),
    });

    // Do not forward remoteIp until the production proxy
    // configuration has been verified.
    void remoteIp;

    let response;

    try {
      response = await fetchImpl(SITEVERIFY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
        signal: AbortSignal.timeout(VERIFICATION_TIMEOUT_MS),
      });
    } catch {
      throw createUnavailableError();
    }

    if (!response || response.ok !== true ||
        typeof response.json !== 'function') {
      throw createUnavailableError();
    }

    let result;

    try {
      result = await response.json();
    } catch {
      throw createUnavailableError();
    }

    // A valid provider response must be a JSON object
    // containing an explicit boolean success property.
    if (
      !result ||
      typeof result !== 'object' ||
      Array.isArray(result) ||
      typeof result.success !== 'boolean'
    ) {
      throw createUnavailableError();
    }

    // Cloudflare explicitly rejected the submitted token.
    if (result.success === false) {
      return false;
    }

    // Successful verification must include both identity
    // attributes so they can be checked.
    if (
      typeof result.hostname !== 'string' ||
      typeof result.action !== 'string' ||
      !result.hostname.trim() ||
      !result.action.trim()
    ) {
      throw createUnavailableError();
    }

    const actualHostname = result.hostname.trim().toLowerCase();
    const actualAction = result.action.trim();

    // Reject tokens verified for a different website or action.
    if (actualHostname !== expectedHostname) {
      return false;
    }

    if (actualAction !== expectedAction) {
      return false;
    }

    return true;
  };
}

module.exports = { createTurnstileVerifier };
