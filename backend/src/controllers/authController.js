const { asyncHandler } = require('../utils/ApiError');
const { validateLogin } = require('../validators/authValidators');
const authService = require('../services/authService');

const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLogin(req.body);
  const result = await authService.login(email, password);
  res.json({
    token: result.token,
    user: result.user,
  });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

module.exports = { login, me };
