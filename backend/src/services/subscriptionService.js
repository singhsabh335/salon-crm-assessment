const Salon = require('../models/Salon');
const Plan = require('../models/Plan');
const SubscriptionHistory = require('../models/SubscriptionHistory');
const { ApiError } = require('../utils/ApiError');
const { ERRORS, SUBSCRIPTION_STATUS, SUBSCRIPTION_ACTIONS } = require('../config/constants');

function addDays(date, days) {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function computeStatus(salon, now = new Date()) {
  if (!salon.currentPlan || !salon.subscriptionEndDate) {
    return SUBSCRIPTION_STATUS.NONE;
  }
  if (now.getTime() > new Date(salon.subscriptionEndDate).getTime()) {
    return SUBSCRIPTION_STATUS.EXPIRED;
  }
  return SUBSCRIPTION_STATUS.ACTIVE;
}

async function getSalonOrThrow(salonId) {
  const salon = await Salon.findById(salonId);
  if (!salon) {
    throw new ApiError(404, ERRORS.NOT_FOUND, 'Salon not found.');
  }
  return salon;
}

async function getSubscriptionState(salonId, now = new Date()) {
  const salon = await Salon.findById(salonId).populate('currentPlan');
  if (!salon) {
    throw new ApiError(404, ERRORS.NOT_FOUND, 'Salon not found.');
  }

  const status = computeStatus(salon, now);
  if (salon.subscriptionStatus !== status) {
    salon.subscriptionStatus = status;
    await salon.save();
  }

  return {
    salon,
    status,
    isActive: status === SUBSCRIPTION_STATUS.ACTIVE,
    currentPlan: salon.currentPlan,
    subscriptionStartDate: salon.subscriptionStartDate,
    subscriptionEndDate: salon.subscriptionEndDate,
  };
}

async function writeHistory({ salonId, plan, startDate, endDate, action }) {
  return SubscriptionHistory.create({
    salonId,
    planId: plan._id,
    startDate,
    endDate,
    price: plan.price,
    action,
  });
}

async function applyPlanToSalon({ salon, plan, action, now = new Date() }) {
  let startDate = now;
  if (action === SUBSCRIPTION_ACTIONS.RENEW && salon.subscriptionEndDate) {
    const currentEnd = new Date(salon.subscriptionEndDate);
    if (currentEnd.getTime() > now.getTime()) {
      startDate = currentEnd;
    }
  }

  const endDate = addDays(startDate, plan.durationInDays);

  salon.currentPlan = plan._id;
  salon.subscriptionStartDate = startDate;
  salon.subscriptionEndDate = endDate;
  salon.subscriptionStatus = SUBSCRIPTION_STATUS.ACTIVE;
  await salon.save();

  const history = await writeHistory({
    salonId: salon._id,
    plan,
    startDate,
    endDate,
    action,
  });

  return { salon, history };
}

async function assignPlan(salonId, planId) {
  const salon = await getSalonOrThrow(salonId);
  const plan = await Plan.findById(planId);
  if (!plan) throw new ApiError(404, ERRORS.NOT_FOUND, 'Plan not found.');
  return applyPlanToSalon({ salon, plan, action: SUBSCRIPTION_ACTIONS.ASSIGN });
}

async function renewPlan(salonId, planId) {
  const salon = await getSalonOrThrow(salonId);
  const resolvedPlanId = planId || salon.currentPlan;
  if (!resolvedPlanId) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'Salon has no current plan to renew. Assign a plan first.');
  }
  const plan = await Plan.findById(resolvedPlanId);
  if (!plan) throw new ApiError(404, ERRORS.NOT_FOUND, 'Plan not found.');
  return applyPlanToSalon({ salon, plan, action: SUBSCRIPTION_ACTIONS.RENEW });
}

async function upgradePlan(salonId, planId) {
  const salon = await getSalonOrThrow(salonId);
  if (!planId) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'planId is required to upgrade.');
  }
  const plan = await Plan.findById(planId);
  if (!plan) throw new ApiError(404, ERRORS.NOT_FOUND, 'Plan not found.');
  if (salon.currentPlan && salon.currentPlan.toString() === plan._id.toString()) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'Upgrade requires a different plan than the current plan.');
  }
  return applyPlanToSalon({ salon, plan, action: SUBSCRIPTION_ACTIONS.UPGRADE });
}

async function listHistory(salonId) {
  const filter = salonId ? { salonId } : {};
  return SubscriptionHistory.find(filter)
    .populate('planId')
    .populate('salonId', 'name')
    .sort({ createdAt: -1 });
}

module.exports = {
  computeStatus,
  getSubscriptionState,
  assignPlan,
  renewPlan,
  upgradePlan,
  listHistory,
};
