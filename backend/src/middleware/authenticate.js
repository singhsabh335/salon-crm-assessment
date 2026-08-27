const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');
const { ApiError } = require('../utils/ApiError');
const { ERRORS, ROLES } = require('../config/constants');

function extractToken(req) {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new ApiError(401, ERRORS.MISSING_TOKEN, 'Authentication token is missing.');
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new ApiError(401, ERRORS.TOKEN_EXPIRED, 'Authentication token has expired.');
      }
      throw new ApiError(401, ERRORS.INVALID_TOKEN, 'Authentication token is invalid.');
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new ApiError(401, ERRORS.INVALID_TOKEN, 'Authenticated user no longer exists.');
    }

    req.user = {
      userId: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      salonId: user.salonId ? user.salonId.toString() : null,
    };

    next();
  } catch (err) {
    next(err);
  }
}

function getTenantSalonId(req) {
  if (req.user.role === ROLES.SUPER_ADMIN) {
    return null;
  }
  return req.user.salonId;
}

module.exports = { authenticate, getTenantSalonId };
