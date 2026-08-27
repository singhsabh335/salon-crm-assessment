const { ApiError } = require('../utils/ApiError');
const env = require('../config/env');

function notFound(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ApiError) {
    const body = { error: err.error, message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: err.message,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Invalid identifier.',
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      error: 'CONFLICT',
      message: 'A record with those unique fields already exists.',
    });
  }

  const status = err.statusCode || 500;
  const payload = {
    error: 'INTERNAL_ERROR',
    message: env.nodeEnv === 'production' ? 'An unexpected error occurred.' : err.message,
  };

  return res.status(status).json(payload);
}

module.exports = { notFound, errorHandler };
