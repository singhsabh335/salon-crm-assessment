const Plan = require('../models/Plan');
const { asyncHandler, ApiError } = require('../utils/ApiError');
const { validatePlanBody } = require('../validators/planValidators');
const { requireObjectId } = require('../validators/common');
const { ERRORS } = require('../config/constants');

const createPlan = asyncHandler(async (req, res) => {
  const payload = validatePlanBody(req.body);
  const plan = await Plan.create(payload);
  res.status(201).json({ plan });
});

const updatePlan = asyncHandler(async (req, res) => {
  requireObjectId(req.params.id, 'id');
  const payload = validatePlanBody(req.body, { partial: true });
  const plan = await Plan.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  });
  if (!plan) throw new ApiError(404, ERRORS.NOT_FOUND, 'Plan not found.');
  res.json({ plan });
});

const listPlans = asyncHandler(async (req, res) => {
  const plans = await Plan.find().sort({ price: 1 });
  res.json({ plans });
});

const getPlan = asyncHandler(async (req, res) => {
  requireObjectId(req.params.id, 'id');
  const plan = await Plan.findById(req.params.id);
  if (!plan) throw new ApiError(404, ERRORS.NOT_FOUND, 'Plan not found.');
  res.json({ plan });
});

module.exports = { createPlan, updatePlan, listPlans, getPlan };
