const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Protects a route: requires "Authorization: Bearer <token>", loads the user
// and attaches it to req.user. Controllers then scope every query to req.user.
module.exports = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError('Please log in to continue.', 401);

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch (err) {
    const msg = err.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again.' : 'Invalid token.';
    throw new AppError(msg, 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new AppError('This account no longer exists.', 401);
  req.user = user;
  next();
});
