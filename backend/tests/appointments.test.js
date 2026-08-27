const request = require('supertest');
const { APPOINTMENT_STATUS } = require('../src/config/constants');
const {
  app,
  twoSalonsReady,
  tokenFor,
  authHeader,
  createAppointmentDoc,
} = require('./helpers');

async function postAppointment(token, body) {
  return request(app).post('/api/appointments').set(authHeader(token)).send(body);
}

describe('APPOINTMENTS', () => {
  test('valid appointment is created with duration from service', async () => {
    const { receptionistA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(receptionistA);
    const res = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '10:00',
    });
    expect(res.status).toBe(201);
    expect(res.body.appointment.startTime).toBe('10:00');
    expect(res.body.appointment.endTime).toBe('10:30');
    expect(res.body.appointment.status).toBe(APPOINTMENT_STATUS.PENDING);
  });

  test('start before 09:00 is rejected', async () => {
    const { ownerA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '08:45',
    });
    expect(res.status).toBe(400);
  });

  test('end after 20:00 is rejected (Hair Color 120m from 19:00)', async () => {
    const { ownerA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const hairColor = catalogA.services.find((s) => s.name === 'Hair Color');
    const res = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: hairColor._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '19:00',
    });
    expect(res.status).toBe(400);
  });

  test('exactly 09:00 is accepted', async () => {
    const { ownerA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '09:00',
    });
    expect(res.status).toBe(201);
    expect(res.body.appointment.startTime).toBe('09:00');
  });

  test('appointment ending at exactly 20:00 is accepted', async () => {
    const { ownerA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const facial = catalogA.services.find((s) => s.name === 'Facial');
    const res = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: facial._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '19:00',
    });
    expect(res.status).toBe(201);
    expect(res.body.appointment.endTime).toBe('20:00');
  });

  test('overlapping appointments for the same staff are rejected with 409', async () => {
    const { ownerA, catalogA, salonA } = await twoSalonsReady();
    await createAppointmentDoc(salonA, catalogA, {
      startTime: '10:00',
      endTime: '11:00',
      service: catalogA.services[1]._id,
    });
    const token = await tokenFor(ownerA);
    const res = await postAppointment(token, {
      client: catalogA.clients[1]._id,
      service: catalogA.services[1]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '10:30',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('STAFF_CONFLICT');
  });

  test('back-to-back appointments are allowed', async () => {
    const { ownerA, catalogA, salonA } = await twoSalonsReady();
    await createAppointmentDoc(salonA, catalogA, {
      startTime: '10:00',
      endTime: '10:30',
    });
    const token = await tokenFor(ownerA);
    const res = await postAppointment(token, {
      client: catalogA.clients[1]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '10:30',
    });
    expect(res.status).toBe(201);
    expect(res.body.appointment.startTime).toBe('10:30');
  });

  test('cancelled appointments do not block a slot', async () => {
    const { ownerA, catalogA, salonA } = await twoSalonsReady();
    await createAppointmentDoc(salonA, catalogA, {
      startTime: '13:00',
      endTime: '13:30',
      status: APPOINTMENT_STATUS.CANCELLED,
    });
    const token = await tokenFor(ownerA);
    const res = await postAppointment(token, {
      client: catalogA.clients[1]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '13:00',
    });
    expect(res.status).toBe(201);
  });

  test('same staff conflict vs different staff allowed at the same time', async () => {
    const { ownerA, catalogA, salonA } = await twoSalonsReady();
    await createAppointmentDoc(salonA, catalogA, {
      staff: catalogA.staff[0]._id,
      startTime: '15:00',
      endTime: '15:30',
    });
    const token = await tokenFor(ownerA);

    const same = await postAppointment(token, {
      client: catalogA.clients[1]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '15:00',
    });
    expect(same.status).toBe(409);

    const different = await postAppointment(token, {
      client: catalogA.clients[1]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[1]._id,
      date: '2026-08-27',
      startTime: '15:00',
    });
    expect(different.status).toBe(201);
  });

  test('owner can cancel an appointment', async () => {
    const { ownerA, salonA, catalogA } = await twoSalonsReady();
    const appt = await createAppointmentDoc(salonA, catalogA);
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .patch(`/api/appointments/${appt._id}`)
      .set(authHeader(token))
      .send({ status: 'CANCELLED' });
    expect(res.status).toBe(200);
    expect(res.body.appointment.status).toBe('CANCELLED');
  });

  test('invalid service id', async () => {
    const { ownerA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: '64b0f0f0f0f0f0f0f0f0f0f0',
      staff: catalogA.clients[0]._id,
      date: '2026-08-27',
      startTime: '10:00',
    });
    expect(res.status).toBe(400);
  });

  test('invalid date/time', async () => {
    const { ownerA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const badDate = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '27-08-2026',
      startTime: '10:00',
    });
    expect(badDate.status).toBe(400);

    const badTime = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '25:00',
    });
    expect(badTime.status).toBe(400);
  });

  test('mismatched endTime vs service duration is rejected', async () => {
    const { ownerA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await postAppointment(token, {
      client: catalogA.clients[0]._id,
      service: catalogA.services[0]._id,
      staff: catalogA.staff[0]._id,
      date: '2026-08-27',
      startTime: '10:00',
      endTime: '12:00',
    });
    expect(res.status).toBe(400);
  });

  test('today endpoint only returns authenticated salon appointments', async () => {
    const { ownerA, salonA, catalogA, salonB, catalogB } = await twoSalonsReady();
    const { getTodayDateString } = require('../src/utils/time');
    const today = getTodayDateString();
    await createAppointmentDoc(salonA, catalogA, { date: today, startTime: '11:00', endTime: '11:30' });
    await createAppointmentDoc(salonB, catalogB, { date: today, startTime: '11:00', endTime: '11:30' });
    const token = await tokenFor(ownerA);
    const res = await request(app).get('/api/appointments/today').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.date).toBe(today);
    expect(res.body.appointments).toHaveLength(1);
    expect(res.body.appointments[0].salonId).toBe(ownerA.salonId.toString());
  });
});
