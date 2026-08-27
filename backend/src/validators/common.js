const mongoose = require('mongoose');
const { ERRORS } = require('../config/constants');
const { ApiError } = require('../utils/ApiError');
const { normalizeTime, isValidDateString } = require('../utils/time');
const { isValidLatitude, isValidLongitude } = require('../utils/geo');

function requireFields(body, fields) {
  const missing = fields.filter((field) => body[field] === undefined || body[field] === null || body[field] === '');
  if (missing.length) {
    throw new ApiError(
      400,
      ERRORS.VALIDATION_ERROR,
      `Missing required field(s): ${missing.join(', ')}.`
    );
  }
}

function requireObjectId(value, fieldName) {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, `${fieldName} is not a valid id.`);
  }
  return value;
}

function requireDate(value, fieldName = 'date') {
  if (!isValidDateString(value)) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, `${fieldName} must be a valid YYYY-MM-DD date.`);
  }
  return value;
}

function requireTime(value, fieldName) {
  const normalized = normalizeTime(value);
  if (!normalized) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, `${fieldName} must be a valid HH:mm time.`);
  }
  return normalized;
}

function parseCoordinates(body) {
  const hasLat = Object.prototype.hasOwnProperty.call(body, 'latitude');
  const hasLon = Object.prototype.hasOwnProperty.call(body, 'longitude');

  if (!hasLat && !hasLon) {
    throw new ApiError(
      400,
      ERRORS.VALIDATION_ERROR,
      'GPS coordinates are missing. Provide latitude and longitude.'
    );
  }
  if (!hasLat) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'latitude is required.');
  }
  if (!hasLon) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'longitude is required.');
  }

  if (!isValidLatitude(body.latitude)) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'latitude must be a number between -90 and 90.');
  }
  if (!isValidLongitude(body.longitude)) {
    throw new ApiError(400, ERRORS.VALIDATION_ERROR, 'longitude must be a number between -180 and 180.');
  }

  return {
    latitude: Number(body.latitude),
    longitude: Number(body.longitude),
  };
}

module.exports = {
  requireFields,
  requireObjectId,
  requireDate,
  requireTime,
  parseCoordinates,
};
