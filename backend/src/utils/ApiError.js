class ApiError extends Error {
  constructor(statusCode, error, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.error = error;
    this.details = details;
  }
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { ApiError, asyncHandler };
