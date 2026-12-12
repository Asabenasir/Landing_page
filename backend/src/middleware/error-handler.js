'use strict';

function errorHandler(logger = console) {
  return function handleError(error, req, res, next) {
    if (res.headersSent) return next(error);

    const requestId = res.locals.requestId;

    if (error?.type === 'entity.too.large') {
      return res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'The submitted message is too large. Please shorten it and try again.',
          requestId,
        },
      });
    }

    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
      return res.status(400).json({
        error: {
          code: 'MALFORMED_JSON',
          message: 'The request could not be read. Please check the form and try again.',
          requestId,
        },
      });
    }

    logger.error?.('Unhandled API error', { requestId, errorName: error?.name || 'Error' });
    return res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong. Please try again later.',
        requestId,
      },
    });
  };
}

module.exports = { errorHandler };
