// Custom error class so controllers can throw errors with a clean HTTP status
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Wraps async route handlers so thrown errors reach the error middleware
// instead of crashing the process or hanging the request.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Final error handler — never leaks raw DB/stack details to the client.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('[error]', err);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong. Please try again.';

  // MySQL-specific error codes get translated into friendly messages
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'That entry already exists.';
  } else if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST') {
    statusCode = 503;
    message = 'The database is currently unavailable. Please try again shortly.';
  } else if (statusCode === 500) {
    message = 'Something went wrong on our end. Please try again.';
  }

  res.status(statusCode).json({ success: false, message });
}

function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Route not found.' });
}

module.exports = { ApiError, asyncHandler, errorHandler, notFound };
