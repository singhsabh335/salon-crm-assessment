const Service = require('../models/Service');
const { asyncHandler } = require('../utils/ApiError');

const list = asyncHandler(async (req, res) => {
  const services = await Service.find({ salonId: req.user.salonId }).sort({ name: 1 });
  res.json({ services });
});

module.exports = { list };
