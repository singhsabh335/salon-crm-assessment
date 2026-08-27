const Salon = require('../models/Salon');
const { asyncHandler } = require('../utils/ApiError');
const subscriptionService = require('../services/subscriptionService');

const listSalons = asyncHandler(async (req, res) => {
  const salons = await Salon.find().populate('currentPlan').sort({ name: 1 });
  const withComputed = [];
  for (const salon of salons) {
    const state = await subscriptionService.getSubscriptionState(salon._id);
    withComputed.push({
      ...salon.toObject(),
      subscriptionStatus: state.status,
    });
  }
  res.json({ salons: withComputed });
});

module.exports = { listSalons };
