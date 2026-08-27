const { asyncHandler } = require('../utils/ApiError');
const { requireObjectId } = require('../validators/common');
const {
  validateCreateAppointment,
  validateUpdateAppointmentStatus,
} = require('../validators/appointmentValidators');
const appointmentService = require('../services/appointmentService');
const { getTodayDateString } = require('../utils/time');

const create = asyncHandler(async (req, res) => {
  const payload = validateCreateAppointment(req.body);
  const appointment = await appointmentService.createAppointment(req.user.salonId, payload);
  res.status(201).json({ appointment });
});

const list = asyncHandler(async (req, res) => {
  const date = req.query.date;
  const appointments = await appointmentService.listAppointments(req.user.salonId, { date });
  res.json({ appointments });
});

const today = asyncHandler(async (req, res) => {
  const date = getTodayDateString();
  const appointments = await appointmentService.listAppointments(req.user.salonId, { date });
  res.json({ date, appointments });
});

const getOne = asyncHandler(async (req, res) => {
  requireObjectId(req.params.id, 'id');
  const appointment = await appointmentService.getAppointmentForSalon(req.user.salonId, req.params.id);
  res.json({ appointment });
});

const updateStatus = asyncHandler(async (req, res) => {
  requireObjectId(req.params.id, 'id');
  const { status } = validateUpdateAppointmentStatus(req.body);
  const appointment = await appointmentService.updateAppointmentStatus(
    req.user.salonId,
    req.params.id,
    status
  );
  res.json({ appointment });
});

module.exports = { create, list, today, getOne, updateStatus };
