const env = require('../config/env');
const { WORKING_HOURS } = require('../config/constants');

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toMinutes(hhmm) {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
}

function fromMinutes(total) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function normalizeTime(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = trimmed.match(/^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  if (!match) return null;
  return `${String(Number(match[1])).padStart(2, '0')}:${match[2]}`;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function addMinutesToTime(hhmm, minutes) {
  return fromMinutes(toMinutes(hhmm) + minutes);
}

/**
 * Active appointments overlap when newStart < existingEnd AND newEnd > existingStart.
 * Equal endpoints (back-to-back) do not overlap.
 */
function timesOverlap(newStart, newEnd, existingStart, existingEnd) {
  return toMinutes(newStart) < toMinutes(existingEnd) && toMinutes(newEnd) > toMinutes(existingStart);
}

function isWithinWorkingHours(startTime, endTime) {
  return (
    toMinutes(startTime) >= toMinutes(WORKING_HOURS.OPENING) &&
    toMinutes(endTime) <= toMinutes(WORKING_HOURS.CLOSING) &&
    toMinutes(startTime) < toMinutes(endTime)
  );
}

function getTodayDateString(timeZone = env.salonTimezone, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

module.exports = {
  TIME_PATTERN,
  DATE_PATTERN,
  toMinutes,
  fromMinutes,
  normalizeTime,
  isValidDateString,
  addMinutesToTime,
  timesOverlap,
  isWithinWorkingHours,
  getTodayDateString,
};
