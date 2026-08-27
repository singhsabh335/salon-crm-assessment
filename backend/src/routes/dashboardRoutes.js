const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authorizeRoles } = require('../middleware/authorizeRoles');
const { ROLES } = require('../config/constants');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.SALON_OWNER, ROLES.RECEPTIONIST));
router.get('/', dashboardController.getDashboard);

module.exports = router;
