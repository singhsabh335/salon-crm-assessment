const { requireFields } = require('./common');
const { ApiError } = require('../utils/ApiError');
const { ERRORS } = require('../config/constants');

function validatePlanBody(body, { partial = false } = {}) {
  const allowed = ['name', 'price', 'durationInDays', 'maxStaff', 'maxAppointments'];
  if (!partial) {
    requireFields(body, allowed);
  }

  const result = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'name is required.');
    result.name = name;
  }
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'price must be a number >= 0.');
    }
    result.price = price;
  }
  if (body.durationInDays !== undefined) {
    const durationInDays = Number(body.durationInDays);
    if (!Number.isInteger(durationInDays) || durationInDays < 1) {
      throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'durationInDays must be an integer >= 1.');
    }
    result.durationInDays = durationInDays;
  }
  if (body.maxStaff !== undefined) {
    const maxStaff = Number(body.maxStaff);
    if (!Number.isInteger(maxStaff) || maxStaff < 1) {
      throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'maxStaff must be an integer >= 1.');
    }
    result.maxStaff = maxStaff;
  }
  if (body.maxAppointments !== undefined) {
    const maxAppointments = Number(body.maxAppointments);
    if (!Number.isInteger(maxAppointments) || maxAppointments < 1) {
      throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'maxAppointments must be an integer >= 1.');
    }
    result.maxAppointments = maxAppointments;
  }

  if (partial && Object.keys(result).length === 0) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'Provide at least one plan field to update.');
  }

  return result;
}

module.exports = { validatePlanBody };
