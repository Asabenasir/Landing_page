
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createEmailSender } = require('../src/services/email.service');

const config = {
  resendApiKey: 're_test_secret',
  emailFrom: 'Website enquiries <enquiries@example.com>',
  emailTo: 'owner@example.com',
};

const inquiry = {
  name: 'Taylor Visitor',
  email: 'taylor@example.com',
  company: 'Example Studio',
  category: 'software-technology',
  budget: 'not-sure-yet',
  timeline: 'within-three-months',
  message: 'I would like to discuss a backend API project.',
};

function successfulResponse() {
  return { ok: true, status: 200 };
}

test('sends a correctly structured notification to Resend', async () => {
  let captured;

  const send = createEmailSender(config, async (url, options) => {
    captured = { url, options };
    return successfulResponse();
  });

  const result = await send(inquiry, 'req_test_123');

  assert.equal(result, true);
  assert.equal(captured.url, 'https://api.resend.com/emails');
  assert.equal(captured.options.method, 'POST');
  assert.equal(
    captured.options.headers.Authorization,
    'Bearer re_test_secret'
  );

  const payload = JSON.parse(captured.options.body);

  assert.equal(payload.from, config.emailFrom);
  assert.deepEqual(payload.to, [config.emailTo]);
  assert.equal(payload.reply_to, inquiry.email);
  assert.equal(
    payload.subject,
    'Website enquiry - Software and Technology'
  );

  assert.match(payload.text, /Request ID: req_test_123/);
  assert.match(payload.text, /Name: Taylor Visitor/);
  assert.match(payload.text, /Email: taylor@example\.com/);
  assert.match(payload.text, /Category: Software and Technology/);
  assert.match(payload.text, /backend API project/);

  assert.equal(payload.html, undefined);
});

test('uses safe fallback text when optional enquiry fields are absent', async () => {
  let capturedPayload;

  const send = createEmailSender(config, async (_url, options) => {
    capturedPayload = JSON.parse(options.body);
    return successfulResponse();
  });

  await send({
    name: 'Taylor Visitor',
    email: 'taylor@example.com',
    category: 'consultation',
    message: 'I would like to arrange a consultation.',
  }, 'req_test_456');

  assert.match(capturedPayload.text, /Company: Not provided/);
  assert.match(capturedPayload.text, /Budget: Not provided/);
  assert.match(capturedPayload.text, /Timeline: Not provided/);

  assert.equal(
    capturedPayload.subject,
    'Website enquiry - Consultation'
  );
});

test('sends visitor messages as plain text rather than HTML', async () => {
  let capturedPayload;

  const message = '<script>alert("x")</script> Please contact me.';

  const send = createEmailSender(config, async (_url, options) => {
    capturedPayload = JSON.parse(options.body);
    return successfulResponse();
  });

  await send({ ...inquiry, message }, 'req_test_789');

  assert.match(capturedPayload.text, /<script>/);
  assert.equal(
    Object.hasOwn(capturedPayload, 'html'),
    false
  );
});

test('maps network failures to a safe provider-unavailable error', async () => {
  const send = createEmailSender(config, async () => {
    throw new Error('Sensitive network diagnostic details');
  });

  await assert.rejects(
    () => send(inquiry, 'req_network_failure'),
    (error) => {
      assert.equal(error.code, 'EMAIL_PROVIDER_UNAVAILABLE');
      assert.equal(error.message, 'EMAIL_PROVIDER_UNAVAILABLE');
      assert.equal(error.message.includes('Sensitive'), false);
      return true;
    }
  );
});

test('maps unsuccessful provider responses to a safe rejected error', async () => {
  const send = createEmailSender(config, async () => ({
    ok: false,
    status: 500,
    text: async () => 'Sensitive provider error details',
  }));

  await assert.rejects(
    () => send(inquiry, 'req_provider_rejected'),
    (error) => {
      assert.equal(error.code, 'EMAIL_PROVIDER_REJECTED');
      assert.equal(error.message, 'EMAIL_PROVIDER_REJECTED');
      assert.equal(error.message.includes('Sensitive'), false);
      return true;
    }
  );
});

test('uses an abort signal for the provider request timeout', async () => {
  let capturedOptions;

  const send = createEmailSender(config, async (_url, options) => {
    capturedOptions = options;
    return successfulResponse();
  });

  await send(inquiry, 'req_timeout_signal');

  assert.ok(capturedOptions.signal instanceof AbortSignal);
  assert.equal(capturedOptions.signal.aborted, false);
});

test('does not expose provider response bodies in application errors', async () => {
  const privateProviderText =
    'provider internal details and account information';

  const send = createEmailSender(config, async () => ({
    ok: false,
    status: 429,
    text: async () => privateProviderText,
  }));

  await assert.rejects(
    () => send(inquiry, 'req_no_provider_body'),
    (error) => {
      assert.equal(
        error.message.includes(privateProviderText),
        false
      );
      return true;
    }
  );
});
