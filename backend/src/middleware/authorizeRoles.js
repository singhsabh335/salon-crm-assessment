const { ApiError } = require('../utils/ApiError');
const { ERRORS } = require('../config/constants');

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(403, ERRORS.FORBIDDEN, 'You do not have permission to perform this action.')
      );
    }
    next();
  };
}

module.exports = { authorizeRoles };
