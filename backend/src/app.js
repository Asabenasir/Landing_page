'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { requestId } = require('./middleware/request-id');
const { errorHandler } = require('./middleware/error-handler');
const { createContactService } = require('./services/contact.service');
const { createContactRouter } = require('./routes/contact.routes');

function createApp({ config, verifyTurnstile, sendNotification, logger = console }) {
  if (!config) throw new TypeError('createApp requires config.');

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxyHops > 0 ? config.trustProxyHops : false);

  app.use(requestId);
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      // Requests without an Origin header (for example health checks) are not browser CORS requests.
      if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    credentials: false,
    maxAge: 600,
  }));
  app.use(express.json({ limit: '16kb', strict: true }));

  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'asabe-nasir-contact-api' });
  });

  const contactService = createContactService({ verifyTurnstile, sendNotification });
  app.use('/api/v1', createContactRouter({ config, contactService, logger }));

  app.use((req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'The requested endpoint was not found.',
        requestId: res.locals.requestId,
      },
    });
  });

  app.use(errorHandler(logger));
  return app;
}

module.exports = { createApp };
