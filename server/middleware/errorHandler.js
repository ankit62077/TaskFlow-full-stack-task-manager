const AppError = require('../utils/AppError');
const { nodeEnv } = require('../config/env');

function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Last middleware in the chain: turns every error into a consistent JSON response.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;
  let errors = err.errors;

  if (err.name === 'ValidationError' && !(err instanceof AppError)) {
    // Mongoose schema validation failure
    status = 400;
    message = 'Validation failed. Please check your input.';
    errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid value supplied.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'That email address is already registered.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in request body.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  }

  if (status >= 500) {
    console.error(err);
    if (nodeEnv === 'production') message = 'Something went wrong on our side.';
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
