const { requireFields, requireObjectId, requireDate, requireTime } = require('./common');
const { APPOINTMENT_STATUS, ERRORS } = require('../config/constants');
const { ApiError } = require('../utils/ApiError');

function validateCreateAppointment(body) {
  requireFields(body, ['client', 'service', 'staff', 'date', 'startTime']);
  return {
    client: requireObjectId(body.client, 'client'),
    service: requireObjectId(body.service, 'service'),
    staff: requireObjectId(body.staff, 'staff'),
    date: requireDate(body.date),
    startTime: requireTime(body.startTime, 'startTime'),
    endTime: body.endTime ? requireTime(body.endTime, 'endTime') : undefined,
  };
}

function validateUpdateAppointmentStatus(body) {
  requireFields(body, ['status']);
  const status = String(body.status).toUpperCase();
  if (!Object.values(APPOINTMENT_STATUS).includes(status)) {
    throw new ApiError(
      400,
      ERRORS.VALIDATION_ERROR,
      `status must be one of: ${Object.values(APPOINTMENT_STATUS).join(', ')}.`
    );
  }
  return { status };
}

module.exports = { validateCreateAppointment, validateUpdateAppointmentStatus };
