const salonService = require('../services/subscriptionService');
const { ApiError } = require('../utils/ApiError');
const { ERRORS, ROLES, SUBSCRIPTION_EXPIRED_MESSAGE } = require('../config/constants');

async function requireActiveSubscription(req, res, next) {
  try {
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    if (!req.user.salonId) {
      throw new ApiError(403, ERRORS.FORBIDDEN, 'No salon is associated with this account.');
    }

    const { isActive } = await salonService.getSubscriptionState(req.user.salonId);
    if (!isActive) {
      throw new ApiError(403, ERRORS.SUBSCRIPTION_EXPIRED, SUBSCRIPTION_EXPIRED_MESSAGE);
    }

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireActiveSubscription };
