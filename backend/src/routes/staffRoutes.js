const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authorizeRoles } = require('../middleware/authorizeRoles');
const { requireActiveSubscription } = require('../middleware/requireActiveSubscription');
const { ROLES } = require('../config/constants');
const staffController = require('../controllers/staffController');

const router = express.Router();

router.use(
  authenticate,
  authorizeRoles(ROLES.SALON_OWNER, ROLES.RECEPTIONIST),
  requireActiveSubscription
);

router.get('/', staffController.list);

module.exports = router;
