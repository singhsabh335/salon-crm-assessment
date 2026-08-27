const Client = require('../models/Client');
const { asyncHandler } = require('../utils/ApiError');

const list = asyncHandler(async (req, res) => {
  const clients = await Client.find({ salonId: req.user.salonId }).sort({ name: 1 });
  res.json({ clients });
});

module.exports = { list };
