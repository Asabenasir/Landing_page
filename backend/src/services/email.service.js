'use strict';

const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

const categoryLabels = {
  'software-technology': 'Software and Technology',
  'finance-business-management': 'Finance and Business Management',
  'data-business-intelligence': 'Data and Business Intelligence',
  'maintenance-support': 'Maintenance and Support',
  consultation: 'Consultation',
  other: 'Other',
};

function createEmailSender(config, fetchImpl = fetch) {
  return async function sendInquiryNotification(inquiry, requestId) {
    const lines = [
      'A new website enquiry has been submitted.',
      '',
      `Request ID: ${requestId}`,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      `Company: ${inquiry.company || 'Not provided'}`,
      `Category: ${categoryLabels[inquiry.category]}`,
      `Budget: ${inquiry.budget || 'Not provided'}`,
      `Timeline: ${inquiry.timeline || 'Not provided'}`,
      '',
      'Message:',
      inquiry.message,
    ];

    let response;
    try {
      response = await fetchImpl(RESEND_EMAILS_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: config.emailFrom,
          to: [config.emailTo],
          reply_to: inquiry.email,
          subject: `Website enquiry - ${categoryLabels[inquiry.category]}`,
          text: lines.join('\n'),
        }),
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      const error = new Error('EMAIL_PROVIDER_UNAVAILABLE');
      error.code = 'EMAIL_PROVIDER_UNAVAILABLE';
      throw error;
    }

    if (!response.ok) {
      const error = new Error('EMAIL_PROVIDER_REJECTED');
      error.code = 'EMAIL_PROVIDER_REJECTED';
      throw error;
    }

    // Do not log the submitted message or provider response body.
    return true;
  };
}

module.exports = { createEmailSender };
