'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const { createContactController } = require('../controllers/contact.controller');

function createContactRouter({ config, contactService, logger }) {
  const router = express.Router();
  const limiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    limit: config.rateLimitMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many submissions have been received. Please wait before trying again.',
          requestId: res.locals.requestId,
        },
      });
    },
  });

  router.post('/contact-inquiries', limiter, createContactController(contactService, logger));
  return router;
}

module.exports = { createContactRouter };
