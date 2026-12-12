'use strict';

const { validateContactInquiry } = require('../schemas/contact.schema');

function createContactController(contactService, logger = console) {
  return async function submitContactInquiry(req, res, next) {
    const parsed = validateContactInquiry(req.body);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please check the submitted fields and try again.',
          fields,
          requestId: res.locals.requestId,
        },
      });
    }

    try {
      await contactService.submit(parsed.data, res.locals.requestId);
      return res.status(202).json({
        status: 'accepted',
        message: 'Your enquiry has been submitted. Thank you for getting in touch.',
        requestId: res.locals.requestId,
      });
    } catch (error) {
      if (error.code === 'BOT_VERIFICATION_FAILED') {
        return res.status(403).json({
          error: {
            code: 'BOT_VERIFICATION_FAILED',
            message: 'We could not verify this submission. Please try again.',
            requestId: res.locals.requestId,
          },
        });
      }

      if (error.code === 'BOT_VERIFICATION_UNAVAILABLE' ||
          error.code === 'EMAIL_PROVIDER_UNAVAILABLE' ||
          error.code === 'EMAIL_PROVIDER_REJECTED') {
        logger.error?.('Contact submission dependency failed', {
          requestId: res.locals.requestId,
          dependencyCode: error.code,
        });
        return res.status(503).json({
          error: {
            code: 'SUBMISSION_TEMPORARILY_UNAVAILABLE',
            message: 'We could not submit your enquiry right now. Please try again or use another contact method.',
            requestId: res.locals.requestId,
          },
        });
      }

      return next(error);
    }
  };
}

module.exports = { createContactController };
