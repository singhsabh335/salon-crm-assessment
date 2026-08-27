const { asyncHandler } = require('../utils/ApiError');
const { requireObjectId } = require('../validators/common');
const subscriptionService = require('../services/subscriptionService');

const assign = asyncHandler(async (req, res) => {
  requireObjectId(req.params.salonId, 'salonId');
  requireObjectId(req.body.planId, 'planId');
  const result = await subscriptionService.assignPlan(req.params.salonId, req.body.planId);
  res.status(201).json({
    salon: result.salon,
    history: result.history,
  });
});

const renew = asyncHandler(async (req, res) => {
  requireObjectId(req.params.salonId, 'salonId');
  const planId = req.body.planId ? requireObjectId(req.body.planId, 'planId') : undefined;
  const result = await subscriptionService.renewPlan(req.params.salonId, planId);
  res.json({
    salon: result.salon,
    history: result.history,
  });
});

const upgrade = asyncHandler(async (req, res) => {
  requireObjectId(req.params.salonId, 'salonId');
  requireObjectId(req.body.planId, 'planId');
  const result = await subscriptionService.upgradePlan(req.params.salonId, req.body.planId);
  res.json({
    salon: result.salon,
    history: result.history,
  });
});

const listHistory = asyncHandler(async (req, res) => {
  const salonId = req.query.salonId ? requireObjectId(req.query.salonId, 'salonId') : undefined;
  const history = await subscriptionService.listHistory(salonId);
  res.json({ history });
});

const getStatus = asyncHandler(async (req, res) => {
  const state = await subscriptionService.getSubscriptionState(req.user.salonId);
  res.json({
    subscriptionStatus: state.status,
    currentPlan: state.currentPlan,
    subscriptionStartDate: state.subscriptionStartDate,
    subscriptionEndDate: state.subscriptionEndDate,
  });
});

module.exports = { assign, renew, upgrade, listHistory, getStatus };
