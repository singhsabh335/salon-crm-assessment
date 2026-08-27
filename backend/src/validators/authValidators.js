const { requireFields } = require('./common');

function validateLogin(body) {
  requireFields(body, ['email', 'password']);
  return {
    email: String(body.email).trim().toLowerCase(),
    password: String(body.password),
  };
}

module.exports = { validateLogin };
