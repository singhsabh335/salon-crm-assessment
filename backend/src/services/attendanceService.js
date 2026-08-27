const Salon = require('../models/Salon');
const Attendance = require('../models/Attendance');
const { ApiError } = require('../utils/ApiError');
const { ERRORS } = require('../config/constants');
const { calculateDistanceInMeters } = require('../utils/geo');
const { getTodayDateString } = require('../utils/time');

async function checkIn({ userId, salonId, latitude, longitude }) {
  const salon = await Salon.findById(salonId);
  if (!salon) {
    throw new ApiError(404, ERRORS.NOT_FOUND, 'Salon not found.');
  }

  if (
    salon.latitude === null ||
    salon.latitude === undefined ||
    salon.longitude === null ||
    salon.longitude === undefined ||
    salon.allowedRadius === null ||
    salon.allowedRadius === undefined
  ) {
    throw new ApiError(
      400,
      ERRORS.VALIDATION_ERROR,
      'Salon geo-fence is not configured (latitude, longitude, allowedRadius).'
    );
  }

  const distance = calculateDistanceInMeters(
    latitude,
    longitude,
    salon.latitude,
    salon.longitude
  );

  if (distance > salon.allowedRadius) {
    throw new ApiError(403, ERRORS.OUT_OF_RANGE, 'You are outside the salon geo-fence.');
  }

  const record = await Attendance.create({
    userId,
    salonId,
    latitude,
    longitude,
    distance,
    timestamp: new Date(),
  });

  return record;
}

async function listAttendance(salonId) {
  return Attendance.find({ salonId }).populate('userId', 'name email role').sort({ timestamp: -1 });
}

async function hasCheckedInToday(userId, salonId, now = new Date()) {
  const today = getTodayDateString(undefined, now);
  const records = await Attendance.find({ userId, salonId }).sort({ timestamp: -1 });
  return records.some((record) => getTodayDateString(undefined, record.timestamp) === today);
}

module.exports = {
  checkIn,
  listAttendance,
  hasCheckedInToday,
};
