const Staff = require('../models/Staff');
const { asyncHandler } = require('../utils/ApiError');

const list = asyncHandler(async (req, res) => {
  const staff = await Staff.find({ salonId: req.user.salonId }).sort({ name: 1 });
  res.json({ staff });
});

module.exports = { list };
