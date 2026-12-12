'use strict';

function createContactService({ verifyTurnstile, sendNotification }) {
  if (typeof verifyTurnstile !== 'function' || typeof sendNotification !== 'function') {
    throw new TypeError('Contact service requires verification and notification functions.');
  }

  return {
    async submit(inquiry, requestId) {
      const isHuman = await verifyTurnstile(inquiry.turnstileToken);
      if (!isHuman) {
        const error = new Error('BOT_VERIFICATION_FAILED');
        error.code = 'BOT_VERIFICATION_FAILED';
        throw error;
      }

      await sendNotification(inquiry, requestId);
      return { accepted: true };
    },
  };
}

module.exports = { createContactService };
