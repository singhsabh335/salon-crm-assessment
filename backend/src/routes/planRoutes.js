const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authorizeRoles } = require('../middleware/authorizeRoles');
const { ROLES } = require('../config/constants');
const planController = require('../controllers/planController');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.SUPER_ADMIN));

router.post('/', planController.createPlan);
router.get('/', planController.listPlans);
router.get('/:id', planController.getPlan);
router.put('/:id', planController.updatePlan);

module.exports = router;
