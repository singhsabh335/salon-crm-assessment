const mongoose = require('mongoose');
const { SUBSCRIPTION_STATUS } = require('../config/constants');

const salonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    currentPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', default: null },
    subscriptionStartDate: { type: Date, default: null },
    subscriptionEndDate: { type: Date, default: null },
    subscriptionStatus: {
      type: String,
      enum: Object.values(SUBSCRIPTION_STATUS),
      default: SUBSCRIPTION_STATUS.NONE,
    },
    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null },
    allowedRadius: { type: Number, min: 0, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Salon', salonSchema);
