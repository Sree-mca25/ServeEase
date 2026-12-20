const config = require('../config/env');
const { AppError } = require('../utils/errors');

function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  // Prisma known request errors
  if (err && err.code === 'P2002') {
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
    return res.status(409).json({
      success: false,
      code: 'UNIQUE_CONSTRAINT_VIOLATION',
      message: `A record with this ${target} already exists.`,
    });
  }

  if (err && err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      message: 'Requested record was not found.',
    });
  }

  if (err && err.code === 'P2003') {
    return res.status(400).json({
      success: false,
      code: 'INVALID_REFERENCE',
      message: 'Referenced record does not exist.',
    });
  }

  if (err instanceof AppError) {
    const payload = {
      success: false,
      code: err.code,
      message: err.message,
    };
    if (err.details) payload.details = err.details;
    return res.status(err.statusCode).json(payload);
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body.',
    });
  }

  if (!config.isTest) {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: config.isProd ? 'An unexpected error occurred.' : err.message || 'Internal server error',
  });
}

module.exports = { notFoundHandler, errorHandler };
