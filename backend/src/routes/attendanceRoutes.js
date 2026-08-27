const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authorizeRoles } = require('../middleware/authorizeRoles');
const { requireActiveSubscription } = require('../middleware/requireActiveSubscription');
const { ROLES } = require('../config/constants');
const attendanceController = require('../controllers/attendanceController');

const router = express.Router();

router.use(
  authenticate,
  authorizeRoles(ROLES.SALON_OWNER, ROLES.RECEPTIONIST),
  requireActiveSubscription
);

router.post('/check-in', attendanceController.checkIn);
router.get('/', attendanceController.list);

module.exports = router;
