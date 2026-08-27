const request = require('supertest');
const Salon = require('../src/models/Salon');
const Attendance = require('../src/models/Attendance');
const { calculateDistanceInMeters, EARTH_RADIUS_METERS } = require('../src/utils/geo');
const {
  app,
  twoSalonsReady,
  tokenFor,
  authHeader,
} = require('./helpers');

function offsetLatitude(baseLat, meters) {
  return baseLat + (meters / EARTH_RADIUS_METERS) * (180 / Math.PI);
}

function pointOnRadius(salon) {
  let meters = salon.allowedRadius;
  let latitude = offsetLatitude(salon.latitude, meters);
  let distance = calculateDistanceInMeters(
    latitude,
    salon.longitude,
    salon.latitude,
    salon.longitude
  );
  while (distance > salon.allowedRadius && meters > 0) {
    meters -= 1e-6;
    latitude = offsetLatitude(salon.latitude, meters);
    distance = calculateDistanceInMeters(
      latitude,
      salon.longitude,
      salon.latitude,
      salon.longitude
    );
  }
  return { latitude, distance };
}

describe('ATTENDANCE / GEO-FENCING', () => {
  test('inside radius is accepted and persisted', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const latitude = offsetLatitude(salonA.latitude, 50);
    const res = await request(app)
      .post('/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude, longitude: salonA.longitude });

    expect(res.status).toBe(201);
    expect(res.body.attendance.salonId).toBe(ownerA.salonId.toString());
    expect(res.body.attendance.distance).toBeLessThanOrEqual(salonA.allowedRadius);
    expect(res.body.attendance.timestamp).toBeTruthy();

    const saved = await Attendance.findById(res.body.attendance._id);
    expect(saved).toBeTruthy();
    expect(saved.userId.toString()).toBe(ownerA._id.toString());
  });

  test('exactly on radius is accepted', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const { latitude, distance } = pointOnRadius(salonA);
    expect(distance).toBeLessThanOrEqual(salonA.allowedRadius);
    expect(salonA.allowedRadius - distance).toBeLessThan(0.01);

    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude, longitude: salonA.longitude });
    expect(res.status).toBe(201);
    expect(res.body.attendance.distance).toBeLessThanOrEqual(salonA.allowedRadius);
  });

  test('outside radius returns 403 OUT_OF_RANGE', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const latitude = offsetLatitude(salonA.latitude, salonA.allowedRadius + 80);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude, longitude: salonA.longitude });
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('OUT_OF_RANGE');
  });

  test('missing latitude', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ longitude: salonA.longitude });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  test('missing longitude', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude: salonA.latitude });
    expect(res.status).toBe(400);
  });

  test('invalid latitude', async () => {
    const { ownerA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude: 120, longitude: 77 });
    expect(res.status).toBe(400);
  });

  test('invalid longitude', async () => {
    const { ownerA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude: 28, longitude: 200 });
    expect(res.status).toBe(400);
  });

  test('missing GPS coordinates', async () => {
    const { ownerA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({});
    expect(res.status).toBe(400);
  });

  test('missing salon coordinates', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    await Salon.findByIdAndUpdate(salonA._id, {
      latitude: null,
      longitude: null,
      allowedRadius: null,
    });
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude: 28.6315, longitude: 77.2167 });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/geo-fence is not configured/i);
  });

  test('does not trust an inside flag from the client', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const latitude = offsetLatitude(salonA.latitude, 5000);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude, longitude: salonA.longitude, inside: true });
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('OUT_OF_RANGE');
  });

  test('dashboard attendance status updates after check-in', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const before = await request(app).get('/api/dashboard').set(authHeader(token));
    expect(before.body.attendanceStatus).toBe('NOT_YET_CHECKED_IN');

    await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({ latitude: salonA.latitude, longitude: salonA.longitude });

    const after = await request(app).get('/api/dashboard').set(authHeader(token));
    expect(after.body.attendanceStatus).toBe('CHECKED_IN');
    expect(typeof after.body.todayAppointmentCount).toBe('number');
    expect(after.body.subscriptionStatus).toBe('ACTIVE');
  });
});
