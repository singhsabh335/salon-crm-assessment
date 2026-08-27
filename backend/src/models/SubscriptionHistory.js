const mongoose = require('mongoose');
const { SUBSCRIPTION_ACTIONS } = require('../config/constants');

const subscriptionHistorySchema = new mongoose.Schema(
  {
    salonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    action: {
      type: String,
      required: true,
      enum: Object.values(SUBSCRIPTION_ACTIONS),
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('SubscriptionHistory', subscriptionHistorySchema);
