const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    durationInMinutes: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    salonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
  },
  { timestamps: true }
);

serviceSchema.index({ salonId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Service', serviceSchema);
