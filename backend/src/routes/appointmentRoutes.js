const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authorizeRoles } = require('../middleware/authorizeRoles');
const { requireActiveSubscription } = require('../middleware/requireActiveSubscription');
const { ROLES } = require('../config/constants');
const appointmentController = require('../controllers/appointmentController');

const router = express.Router();

router.use(
  authenticate,
  authorizeRoles(ROLES.SALON_OWNER, ROLES.RECEPTIONIST),
  requireActiveSubscription
);

router.get('/today', appointmentController.today);
router.get('/', appointmentController.list);
router.post('/', appointmentController.create);
router.get('/:id', appointmentController.getOne);
router.patch(
  '/:id',
  authorizeRoles(ROLES.SALON_OWNER),
  appointmentController.updateStatus
);

module.exports = router;
