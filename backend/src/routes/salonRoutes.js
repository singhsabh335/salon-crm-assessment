const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authorizeRoles } = require('../middleware/authorizeRoles');
const { ROLES } = require('../config/constants');
const salonController = require('../controllers/salonController');
const subscriptionController = require('../controllers/subscriptionController');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.SUPER_ADMIN));

router.get('/', salonController.listSalons);
router.post('/:salonId/subscription/assign', subscriptionController.assign);
router.post('/:salonId/subscription/renew', subscriptionController.renew);
router.post('/:salonId/subscription/upgrade', subscriptionController.upgrade);

module.exports = router;
