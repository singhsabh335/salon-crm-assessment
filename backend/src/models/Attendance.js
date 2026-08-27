const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    salonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    distance: { type: Number, required: true, min: 0 },
    timestamp: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

attendanceSchema.index({ salonId: 1, userId: 1, timestamp: -1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
