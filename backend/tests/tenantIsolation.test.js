const request = require('supertest');
const Attendance = require('../src/models/Attendance');
const {
  app,
  twoSalonsReady,
  tokenFor,
  authHeader,
  createAppointmentDoc,
} = require('./helpers');

describe('TENANT ISOLATION', () => {
  test('Salon A cannot access Salon B appointments', async () => {
    const { ownerA, salonB, catalogB } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const other = await createAppointmentDoc(salonB, catalogB, { startTime: '11:00', endTime: '11:30' });

    const list = await request(app).get('/api/appointments').set(authHeader(token));
    expect(list.status).toBe(200);
    expect(list.body.appointments.every((item) => item.salonId === ownerA.salonId.toString())).toBe(true);
    expect(list.body.appointments.find((item) => item._id === other._id.toString())).toBeUndefined();

    const byId = await request(app)
      .get(`/api/appointments/${other._id}`)
      .set(authHeader(token));
    expect(byId.status).toBe(404);

    const spoof = await request(app)
      .get('/api/appointments')
      .query({ salonId: salonB._id.toString() })
      .set(authHeader(token));
    expect(spoof.status).toBe(200);
    expect(spoof.body.appointments.find((item) => item._id === other._id.toString())).toBeUndefined();
  });

  test('Salon A cannot access Salon B clients', async () => {
    const { ownerA, catalogB } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app).get('/api/clients').set(authHeader(token));
    expect(res.status).toBe(200);
    const ids = res.body.clients.map((c) => c._id);
    expect(ids).not.toContain(catalogB.clients[0]._id.toString());
  });

  test('Salon A cannot access Salon B staff', async () => {
    const { ownerA, catalogB } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app).get('/api/staff').set(authHeader(token));
    expect(res.status).toBe(200);
    const ids = res.body.staff.map((s) => s._id);
    expect(ids).not.toContain(catalogB.staff[0]._id.toString());
  });

  test('Salon A cannot access Salon B attendance', async () => {
    const { ownerA, ownerB, salonB } = await twoSalonsReady();
    await Attendance.create({
      userId: ownerB._id,
      salonId: salonB._id,
      latitude: salonB.latitude,
      longitude: salonB.longitude,
      distance: 0,
      timestamp: new Date(),
    });

    const token = await tokenFor(ownerA);
    const res = await request(app).get('/api/attendance').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.attendance.every((row) => row.salonId === ownerA.salonId.toString())).toBe(true);
    expect(res.body.attendance).toHaveLength(0);
  });

  test('body salonId cannot hijack check-in to another salon', async () => {
    const { ownerA, salonB } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .post('/api/attendance/check-in')
      .set(authHeader(token))
      .send({
        latitude: salonB.latitude,
        longitude: salonB.longitude,
        salonId: salonB._id.toString(),
      });
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('OUT_OF_RANGE');
  });

  test('cannot book using another salon staff/client/service', async () => {
    const { ownerA, catalogA, catalogB } = await twoSalonsReady();
    const token = await tokenFor(ownerA);

    const wrongStaff = await request(app)
      .post('/api/appointments')
      .set(authHeader(token))
      .send({
        client: catalogA.clients[0]._id,
        service: catalogA.services[0]._id,
        staff: catalogB.staff[0]._id,
        date: '2026-08-27',
        startTime: '10:00',
      });
    expect(wrongStaff.status).toBe(403);

    const wrongClient = await request(app)
      .post('/api/appointments')
      .set(authHeader(token))
      .send({
        client: catalogB.clients[0]._id,
        service: catalogA.services[0]._id,
        staff: catalogA.staff[0]._id,
        date: '2026-08-27',
        startTime: '10:00',
      });
    expect(wrongClient.status).toBe(403);

    const wrongService = await request(app)
      .post('/api/appointments')
      .set(authHeader(token))
      .send({
        client: catalogA.clients[0]._id,
        service: catalogB.services[0]._id,
        staff: catalogA.staff[0]._id,
        date: '2026-08-27',
        startTime: '10:00',
      });
    expect(wrongService.status).toBe(403);
  });
});
