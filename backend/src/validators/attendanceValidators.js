const { parseCoordinates } = require('./common');

function validateCheckIn(body) {
  return parseCoordinates(body);
}

module.exports = { validateCheckIn };
