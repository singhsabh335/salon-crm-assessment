const {
  calculateDistanceInMeters,
  EARTH_RADIUS_METERS,
} = require('../src/utils/geo');

describe('GEO / Haversine', () => {
  test('same point is 0 meters', () => {
    expect(calculateDistanceInMeters(28.6315, 77.2167, 28.6315, 77.2167)).toBeCloseTo(0, 6);
  });

  test('1 degree of latitude is Earth circumference / 360', () => {
    const expected = (EARTH_RADIUS_METERS * Math.PI) / 180;
    expect(calculateDistanceInMeters(0, 0, 1, 0)).toBeCloseTo(expected, 3);
  });

  test('distance is symmetric', () => {
    const a = calculateDistanceInMeters(28.6315, 77.2167, 19.0596, 72.8295);
    const b = calculateDistanceInMeters(19.0596, 72.8295, 28.6315, 77.2167);
    expect(a).toBeCloseTo(b, 6);
    expect(a).toBeGreaterThan(1_000_000);
  });
});
