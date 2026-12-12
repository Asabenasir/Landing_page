'use strict';

const { randomUUID } = require('node:crypto');

function requestId(req, res, next) {
  const id = randomUUID();
  res.locals.requestId = id;
  res.setHeader('X-Request-ID', id);
  next();
}

module.exports = { requestId };
