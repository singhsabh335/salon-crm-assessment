const Appointment = require('../models/Appointment');
const Client = require('../models/Client');
const Staff = require('../models/Staff');
const Service = require('../models/Service');
const { ApiError } = require('../utils/ApiError');
const {
  ERRORS,
  APPOINTMENT_STATUS,
  WORKING_HOURS,
} = require('../config/constants');
const {
  addMinutesToTime,
  timesOverlap,
  isWithinWorkingHours,
} = require('../utils/time');
const { getSubscriptionState } = require('./subscriptionService');

async function assertBelongsToSalon(model, id, salonId, label) {
  const doc = await model.findById(id);
  if (!doc) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, `${label} is invalid.`);
  }
  if (doc.salonId.toString() !== salonId) {
    throw new ApiError(
      403,
      ERRORS.FORBIDDEN,
      `${label} does not belong to your salon.`
    );
  }
  return doc;
}

async function findStaffConflicts({ salonId, staffId, date, startTime, endTime, excludeId }) {
  const filter = {
    salonId,
    staff: staffId,
    date,
    status: { $ne: APPOINTMENT_STATUS.CANCELLED },
  };
  if (excludeId) filter._id = { $ne: excludeId };

  const existing = await Appointment.find(filter);
  return existing.filter((appt) => timesOverlap(startTime, endTime, appt.startTime, appt.endTime));
}

async function createAppointment(salonId, payload) {
  const client = await assertBelongsToSalon(Client, payload.client, salonId, 'client');
  const staff = await assertBelongsToSalon(Staff, payload.staff, salonId, 'staff');
  const service = await assertBelongsToSalon(Service, payload.service, salonId, 'service');

  const startTime = payload.startTime;
  const computedEnd = addMinutesToTime(startTime, service.durationInMinutes);

  if (payload.endTime && payload.endTime !== computedEnd) {
    throw new ApiError(
      400,
      ERRORS.VALIDATION_ERROR,
      `endTime must match the service duration (${service.durationInMinutes} minutes). Expected ${computedEnd}.`
    );
  }

  const endTime = computedEnd;

  if (!isWithinWorkingHours(startTime, endTime)) {
    throw new ApiError(
      400,
      ERRORS.VALIDATION_ERROR,
      `Appointment must fall fully inside working hours ${WORKING_HOURS.OPENING}–${WORKING_HOURS.CLOSING}.`
    );
  }

  const conflicts = await findStaffConflicts({
    salonId,
    staffId: staff._id,
    date: payload.date,
    startTime,
    endTime,
  });

  if (conflicts.length) {
    throw new ApiError(
      409,
      ERRORS.STAFF_CONFLICT,
      'This staff member already has an overlapping appointment.',
      {
        conflicts: conflicts.map((item) => ({
          id: item._id,
          startTime: item.startTime,
          endTime: item.endTime,
          status: item.status,
        })),
      }
    );
  }

  const subscription = await getSubscriptionState(salonId);
  if (subscription.currentPlan && subscription.currentPlan.maxAppointments) {
    const used = await Appointment.countDocuments({
      salonId,
      status: { $ne: APPOINTMENT_STATUS.CANCELLED },
      createdAt: {
        $gte: subscription.subscriptionStartDate,
        $lte: subscription.subscriptionEndDate,
      },
    });
    if (used >= subscription.currentPlan.maxAppointments) {
      throw new ApiError(
        403,
        ERRORS.FORBIDDEN,
        'This salon has reached the maximum appointments allowed by the current plan.'
      );
    }
  }

  const appointment = await Appointment.create({
    client: client._id,
    service: service._id,
    staff: staff._id,
    date: payload.date,
    startTime,
    endTime,
    status: APPOINTMENT_STATUS.PENDING,
    salonId,
  });

  return appointment.populate(['client', 'service', 'staff']);
}

async function listAppointments(salonId, { date } = {}) {
  const filter = { salonId };
  if (date) filter.date = date;
  return Appointment.find(filter)
    .populate('client', 'name phone email')
    .populate('service', 'name durationInMinutes price')
    .populate('staff', 'name roleTitle')
    .sort({ date: 1, startTime: 1 });
}

async function getAppointmentForSalon(salonId, appointmentId) {
  const appointment = await Appointment.findOne({ _id: appointmentId, salonId })
    .populate('client', 'name phone email')
    .populate('service', 'name durationInMinutes price')
    .populate('staff', 'name roleTitle');
  if (!appointment) {
    throw new ApiError(404, ERRORS.NOT_FOUND, 'Appointment not found.');
  }
  return appointment;
}

async function updateAppointmentStatus(salonId, appointmentId, status) {
  const appointment = await Appointment.findOne({ _id: appointmentId, salonId });
  if (!appointment) {
    throw new ApiError(404, ERRORS.NOT_FOUND, 'Appointment not found.');
  }

  if (
    status !== APPOINTMENT_STATUS.CANCELLED &&
    appointment.status === APPOINTMENT_STATUS.CANCELLED
  ) {
    const conflicts = await findStaffConflicts({
      salonId,
      staffId: appointment.staff,
      date: appointment.date,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      excludeId: appointment._id,
    });
    if (conflicts.length) {
      throw new ApiError(
        409,
        ERRORS.STAFF_CONFLICT,
        'This staff member already has an overlapping appointment.'
      );
    }
  }

  appointment.status = status;
  await appointment.save();
  return appointment.populate(['client', 'service', 'staff']);
}

module.exports = {
  createAppointment,
  listAppointments,
  getAppointmentForSalon,
  updateAppointmentStatus,
  findStaffConflicts,
};
