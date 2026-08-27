const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authorizeRoles } = require('../middleware/authorizeRoles');
const { ROLES } = require('../config/constants');
const subscriptionController = require('../controllers/subscriptionController');

const router = express.Router();

router.get(
  '/history',
  authenticate,
  authorizeRoles(ROLES.SUPER_ADMIN),
  subscriptionController.listHistory
);

router.get(
  '/status',
  authenticate,
  authorizeRoles(ROLES.SALON_OWNER),
  subscriptionController.getStatus
);

module.exports = router;
