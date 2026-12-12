'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');

const config = {
  allowedOrigins: ['http://localhost:4321'],
  trustProxyHops: 0,
  rateLimitWindowMs: 60_000,
  rateLimitMax: 5,
};

function createTestApp(overrides = {}) {
  const calls = { verify: 0, notify: 0 };
  const app = createApp({
    config,
    verifyTurnstile: async (token) => {
      calls.verify += 1;
      return overrides.verifyResult === undefined ? token === 'valid-test-token' : overrides.verifyResult;
    },
    sendNotification: async () => {
      calls.notify += 1;
      if (overrides.emailFails) {
        const error = new Error('test provider failure');
        error.code = 'EMAIL_PROVIDER_UNAVAILABLE';
        throw error;
      }
    },
    logger: { error() {} },
  });
  return { app, calls };
}

const validPayload = {
  name: 'Ahmed Visitor',
  email: 'ahmed@example.com',
  company: 'Example Studio',
  category: 'software-technology',
  budget: 'not-sure-yet',
  timeline: 'within-three-months',
  message: 'I would like to discuss a backend API project for my business.',
  turnstileToken: 'valid-test-token',
};

test('GET /health returns a basic liveness response', async () => {
  const { app } = createTestApp();
  const response = await request(app).get('/health').expect(200);
  assert.equal(response.body.status, 'ok');
  assert.ok(response.headers['x-request-id']);
});

test('valid enquiry is verified and accepted for notification', async () => {
  const { app, calls } = createTestApp();
  const response = await request(app)
    .post('/api/v1/contact-inquiries')
    .set('Origin', 'http://localhost:4321')
    .send(validPayload)
    .expect(202);

  assert.equal(response.body.status, 'accepted');
  assert.equal(calls.verify, 1);
  assert.equal(calls.notify, 1);
});

test('invalid input is rejected before external services are called', async () => {
  const { app, calls } = createTestApp();
  await request(app)
    .post('/api/v1/contact-inquiries')
    .send({ ...validPayload, email: 'not-an-email' })
    .expect(400);

  assert.equal(calls.verify, 0);
  assert.equal(calls.notify, 0);
});

test('unknown request fields are rejected', async () => {
  const { app } = createTestApp();
  await request(app)
    .post('/api/v1/contact-inquiries')
    .send({ ...validPayload, isAdmin: true })
    .expect(400);
});

test('failed bot verification is rejected and no email is sent', async () => {
  const { app, calls } = createTestApp({ verifyResult: false });
  await request(app)
    .post('/api/v1/contact-inquiries')
    .send(validPayload)
    .expect(403);

  assert.equal(calls.notify, 0);
});

test('email provider failure returns a safe retryable response', async () => {
  const { app } = createTestApp({ emailFails: true });
  const response = await request(app)
    .post('/api/v1/contact-inquiries')
    .send(validPayload)
    .expect(503);

  assert.equal(response.body.error.code, 'SUBMISSION_TEMPORARILY_UNAVAILABLE');
  assert.equal(response.body.error.message.includes('provider'), false);
});

test('unapproved browser origin does not receive an allow-origin header', async () => {
  const { app } = createTestApp();
  const response = await request(app)
    .options('/api/v1/contact-inquiries')
    .set('Origin', 'https://unapproved.example')
    .set('Access-Control-Request-Method', 'POST');

  assert.equal(response.headers['access-control-allow-origin'], undefined);
});

test('oversized JSON payload is rejected', async () => {
  const { app } = createTestApp();
  const tooLarge = { ...validPayload, message: 'x'.repeat(20_000) };
  const response = await request(app)
    .post('/api/v1/contact-inquiries')
    .send(tooLarge)
    .expect(413);

  assert.equal(response.body.error.code, 'PAYLOAD_TOO_LARGE');
});


test('malformed JSON is rejected with a safe error response', async () => {
  const { app } = createTestApp();

  const response = await request(app)
    .post('/api/v1/contact-inquiries')
    .set('Content-Type', 'application/json')
    .send('{"name":')
    .expect(400);

  assert.equal(response.body.error.code, 'MALFORMED_JSON');
  assert.ok(response.body.error.requestId);
});

test('security headers are present and Express signature is hidden', async () => {
  const { app } = createTestApp();

  const response = await request(app)
    .get('/health')
    .expect(200);

  assert.equal(response.headers['x-powered-by'], undefined);
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.equal(response.headers['x-frame-options'], 'SAMEORIGIN');
  assert.ok(response.headers['content-security-policy']);
});

test('contact endpoint blocks requests after the configured rate limit', async () => {
  const { app, calls } = createTestApp();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await request(app)
      .post('/api/v1/contact-inquiries')
      .send({})
      .expect(400);
  }

  const response = await request(app)
    .post('/api/v1/contact-inquiries')
    .send({})
    .expect(429);

  assert.equal(response.body.error.code, 'RATE_LIMITED');
  assert.ok(response.body.error.requestId);

  assert.equal(calls.verify, 0);
  assert.equal(calls.notify, 0);
});


const invalidSingleLineValues = [
  ['name', 'Ahmed Visitor\nCategory: Consultation'],
  ['company', 'Example Studio\r\nBudget: unlimited'],
  ['budget', 'not-sure-yet\nTimeline: immediate'],
  ['timeline', 'within-three-months\r\nCategory: other'],
  ['category', 'unsupported-category'],
];

for (const [field, value] of invalidSingleLineValues) {
  test(`rejects invalid ${field} before external services are called`, async () => {
    const { app, calls } = createTestApp();

    const response = await request(app)
      .post('/api/v1/contact-inquiries')
      .send({ ...validPayload, [field]: value })
      .expect(400);

    assert.equal(response.body.error.code, 'VALIDATION_ERROR');
    assert.equal(calls.verify, 0);
    assert.equal(calls.notify, 0);
  });
}

test('allows legitimate multiline visitor messages', async () => {
  const { app, calls } = createTestApp();

  await request(app)
    .post('/api/v1/contact-inquiries')
    .send({
      ...validPayload,
      message: 'Hello,\n\nI would like to discuss a backend API project.',
    })
    .expect(202);

  assert.equal(calls.verify, 1);
  assert.equal(calls.notify, 1);
});
