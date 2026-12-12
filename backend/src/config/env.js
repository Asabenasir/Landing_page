
'use strict';

const { isIP } = require('node:net');

const EMAIL_LOCAL_PART =
  /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/i;

const EMAIL_DOMAIN_LABEL =
  /^[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?$/i;

const PLACEHOLDER_SECRET =
  /replace[-_ ]?with|placeholder|change[-_ ]?me|your[-_ ]+(?:key|secret)|example|dummy|test[-_ ]?(?:key|secret)/i;

function parsePositiveInteger(value, fallback, name, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined || value === '') return fallback;

  const parsed = Number(value);

  if (
    !Number.isInteger(parsed) ||
    parsed <= 0 ||
    parsed > maximum
  ) {
    throw new Error(
      `${name} must be a positive integer no greater than ${maximum}.`
    );
  }

  return parsed;
}

function parseNonNegativeInteger(value, fallback, name) {
  if (value === undefined || value === '') return fallback;

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }

  return parsed;
}

function parseOrigins(value) {
  return String(value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isValidHostname(hostname) {
  if (!hostname || hostname.length > 253) return false;

  if (isIP(hostname) !== 0) return false;

  const labels = hostname.split('.');

  if (labels.length < 2) return false;

  return labels.every(
    (label) =>
      label.length <= 63 &&
      EMAIL_DOMAIN_LABEL.test(label)
  );
}

function isReservedHostname(hostname) {
  const host = hostname.toLowerCase();

  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.test') ||
    host.endsWith('.invalid') ||
    host === 'example.com' ||
    host.endsWith('.example.com') ||
    host === 'example.org' ||
    host.endsWith('.example.org') ||
    host === 'example.net' ||
    host.endsWith('.example.net')
  );
}

function parseEmailAddress(value, name, { allowDisplayName = false } = {}) {
  const input = String(value ?? '').trim();

  if (!input || /[\r\n\0]/.test(input)) {
    throw new Error(`${name} must contain a valid email address.`);
  }

  let address = input;

  if (allowDisplayName) {
    const match = /^(.*?)<([^<>]+)>$/.exec(input);

    if (match) {
      const displayName = match[1].trim();

      if (!displayName) {
        throw new Error(`${name} must contain a valid display name.`);
      }

      address = match[2].trim();
    } else if (/[<>]/.test(input)) {
      throw new Error(`${name} must contain a valid email address.`);
    }
  } else if (/[<>]/.test(input)) {
    throw new Error(`${name} must contain a valid email address.`);
  }

  const parts = address.split('@');

  if (parts.length !== 2) {
    throw new Error(`${name} must contain a valid email address.`);
  }

  const [localPart, domain] = parts;

  if (
    localPart.length > 64 ||
    !EMAIL_LOCAL_PART.test(localPart) ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..')
  ) {
    throw new Error(`${name} must contain a valid email address.`);
  }

  if (
    !domain ||
    domain.length > 253 ||
    domain.split('.').length < 2 ||
    !domain.split('.').every(
      (label) =>
        label.length <= 63 &&
        EMAIL_DOMAIN_LABEL.test(label)
    )
  ) {
    throw new Error(`${name} must contain a valid email address.`);
  }

  return {
    value: input,
    address,
    domain: domain.toLowerCase(),
  };
}

function rejectPlaceholderSecret(value, name) {
  if (PLACEHOLDER_SECRET.test(value)) {
    throw new Error(
      `${name} must contain a real production credential, not a placeholder.`
    );
  }
}

function validateProductionConfiguration({
  turnstileSecretKey,
  turnstileExpectedHostname,
  resendApiKey,
  emailFrom,
  emailTo,
  allowedOrigins,
}) {
  if (
    !turnstileExpectedHostname ||
    !isValidHostname(turnstileExpectedHostname) ||
    isReservedHostname(turnstileExpectedHostname)
  ) {
    throw new Error(
      'TURNSTILE_EXPECTED_HOSTNAME must be a valid public website hostname in production.'
    );
  }

  rejectPlaceholderSecret(
    turnstileSecretKey,
    'TURNSTILE_SECRET_KEY'
  );

  rejectPlaceholderSecret(
    resendApiKey,
    'RESEND_API_KEY'
  );

  for (const origin of allowedOrigins) {
    if (new URL(origin).protocol !== 'https:') {
      throw new Error(
        `ALLOWED_ORIGINS entries must use HTTPS in production: ${origin}`
      );
    }
  }

  for (const [name, email] of [
    ['EMAIL_FROM', emailFrom],
    ['EMAIL_TO', emailTo],
  ]) {
    if (
      isReservedHostname(email.domain) ||
      email.domain === 'example.org' ||
      email.domain === 'example.net'
    ) {
      throw new Error(
        `${name} must use a real production email domain, not an example domain.`
      );
    }
  }
}

function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';

  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error(
      'NODE_ENV must be development, test, or production.'
    );
  }

  const required = [
    'TURNSTILE_SECRET_KEY',
    'RESEND_API_KEY',
    'EMAIL_FROM',
    'EMAIL_TO',
  ];

  const values = {};

  for (const key of required) {
    const value = String(env[key] ?? '').trim();

    if (!value) {
      throw new Error(
        `Missing required environment variables: ${key}`
      );
    }

    values[key] = value;
  }

  const allowedOrigins = parseOrigins(env.ALLOWED_ORIGINS);

  if (allowedOrigins.length === 0) {
    throw new Error(
      'ALLOWED_ORIGINS must contain at least one explicit origin.'
    );
  }

  for (const origin of allowedOrigins) {
    let parsed;

    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(
        `ALLOWED_ORIGINS contains an invalid URL: ${origin}`
      );
    }

    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.origin !== origin
    ) {
      throw new Error(
        `ALLOWED_ORIGINS entries must be exact origins without paths: ${origin}`
      );
    }
  }

  const port = parsePositiveInteger(
    env.PORT,
    6060,
    'PORT',
    65535
  );

  const trustProxyHops = parseNonNegativeInteger(
    env.TRUST_PROXY_HOPS,
    0,
    'TRUST_PROXY_HOPS'
  );

  const turnstileExpectedHostname = String(
    env.TURNSTILE_EXPECTED_HOSTNAME || ''
  ).trim().toLowerCase();

  const turnstileExpectedAction = String(
    env.TURNSTILE_EXPECTED_ACTION || 'contact'
  ).trim();

  if (!turnstileExpectedAction) {
    throw new Error(
      'TURNSTILE_EXPECTED_ACTION must not be empty.'
    );
  }

  const emailFrom = parseEmailAddress(
    values.EMAIL_FROM,
    'EMAIL_FROM',
    { allowDisplayName: true }
  );

  const emailTo = parseEmailAddress(
    values.EMAIL_TO,
    'EMAIL_TO'
  );

  if (nodeEnv === 'production') {
    validateProductionConfiguration({
      turnstileSecretKey: values.TURNSTILE_SECRET_KEY,
      turnstileExpectedHostname,
      resendApiKey: values.RESEND_API_KEY,
      emailFrom,
      emailTo,
      allowedOrigins,
    });
  }

  return Object.freeze({
    nodeEnv,
    port,
    allowedOrigins: Object.freeze(allowedOrigins),
    trustProxyHops,
    turnstileSecretKey: values.TURNSTILE_SECRET_KEY,
    turnstileExpectedHostname,
    turnstileExpectedAction,
    resendApiKey: values.RESEND_API_KEY,
    emailFrom: emailFrom.value,
    emailTo: emailTo.value,
    rateLimitWindowMs: parsePositiveInteger(
      env.RATE_LIMIT_WINDOW_MS,
      15 * 60 * 1000,
      'RATE_LIMIT_WINDOW_MS'
    ),
    rateLimitMax: parsePositiveInteger(
      env.RATE_LIMIT_MAX,
      5,
      'RATE_LIMIT_MAX'
    ),
  });
}

module.exports = { loadConfig };
