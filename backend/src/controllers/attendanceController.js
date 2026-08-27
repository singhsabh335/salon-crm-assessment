const { asyncHandler } = require('../utils/ApiError');
const { validateCheckIn } = require('../validators/attendanceValidators');
const attendanceService = require('../services/attendanceService');

const checkIn = asyncHandler(async (req, res) => {
  const { latitude, longitude } = validateCheckIn(req.body);
  const attendance = await attendanceService.checkIn({
    userId: req.user.userId,
    salonId: req.user.salonId,
    latitude,
    longitude,
  });
  res.status(201).json({
    message: 'Check-in accepted.',
    attendance,
  });
});

const list = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.listAttendance(req.user.salonId);
  res.json({ attendance });
});

module.exports = { checkIn, list };
