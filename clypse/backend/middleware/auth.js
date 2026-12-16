const jwt = require('jsonwebtoken');
const { ApiError } = require('./errorHandler');

// Protects routes — requires a valid Bearer token and attaches { id, email, name } to req.user
function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      throw new ApiError(401, 'You must be logged in to do that.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err instanceof ApiError) return next(err);
    next(new ApiError(401, 'Your session has expired. Please log in again.'));
  }
}

// Public routes can still recognise a logged-in viewer (for "your review")
// without rejecting anonymous visitors or expired tokens.
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    req.user = null;
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
