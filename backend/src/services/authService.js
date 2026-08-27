const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const { ApiError } = require('../utils/ApiError');
const { ERRORS } = require('../config/constants');

async function login(email, password) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, ERRORS.INVALID_CREDENTIALS, 'Invalid email or password.');
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    throw new ApiError(401, ERRORS.INVALID_CREDENTIALS, 'Invalid email or password.');
  }

  const identity = user.toSafeJSON();
  const token = signToken({
    userId: identity.id,
    email: identity.email,
    role: identity.role,
    salonId: identity.salonId,
  });

  return { token, user: identity };
}

module.exports = { login };
