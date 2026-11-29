const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const { validateRegister, validateLogin } = require('../utils/validators');

const signToken = (userId) => jwt.sign({ sub: userId }, jwtSecret, { expiresIn: jwtExpiresIn });

// A real bcrypt hash of a throwaway string. When the email isn't found we still
// run a comparison so response time doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { errors, value } = validateRegister(req.body);
  if (Object.keys(errors).length) throw AppError.validation(errors);

  if (await User.exists({ email: value.email })) {
    throw new AppError('That email address is already registered.', 409, {
      email: 'That email address is already registered.',
    });
  }

  const user = await User.create(value); // password is hashed by the model hook
  res.status(201).json({ token: signToken(user.id), user });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { errors, value } = validateLogin(req.body);
  if (Object.keys(errors).length) throw AppError.validation(errors);

  const user = await User.findOne({ email: value.email }).select('+password');
  const ok = user ? await user.comparePassword(value.password) : await bcrypt.compare(value.password, DUMMY_HASH);
  if (!user || !ok) throw new AppError('Invalid email or password.', 401);

  res.json({ token: signToken(user.id), user });
});

// GET /api/auth/me  (protected) - lets the frontend restore a session on page load
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});
