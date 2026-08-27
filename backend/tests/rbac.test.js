const request = require('supertest');
const {
  app,
  twoSalonsReady,
  tokenFor,
  authHeader,
  createPlan,
  createAppointmentDoc,
} = require('./helpers');

describe('RBAC', () => {
  test('Super Admin can create, update, and view plans', async () => {
    const { admin } = await twoSalonsReady();
    const token = await tokenFor(admin);

    const created = await request(app)
      .post('/api/plans')
      .set(authHeader(token))
      .send({
        name: 'Gold',
        price: 1999,
        durationInDays: 30,
        maxStaff: 8,
        maxAppointments: 120,
      });
    expect(created.status).toBe(201);
    expect(created.body.plan.name).toBe('Gold');

    const updated = await request(app)
      .put(`/api/plans/${created.body.plan._id}`)
      .set(authHeader(token))
      .send({ price: 2199 });
    expect(updated.status).toBe(200);
    expect(updated.body.plan.price).toBe(2199);

    const listed = await request(app).get('/api/plans').set(authHeader(token));
    expect(listed.status).toBe(200);
    expect(listed.body.plans.length).toBeGreaterThanOrEqual(1);
  });

  test('Super Admin can view salons, assign/renew, and view history', async () => {
    const { admin, salonA } = await twoSalonsReady();
    const token = await tokenFor(admin);
    const plan = await createPlan({ name: 'Renewable' });

    const salons = await request(app).get('/api/salons').set(authHeader(token));
    expect(salons.status).toBe(200);
    expect(salons.body.salons).toHaveLength(2);

    const assigned = await request(app)
      .post(`/api/salons/${salonA._id}/subscription/assign`)
      .set(authHeader(token))
      .send({ planId: plan._id });
    expect(assigned.status).toBe(201);
    expect(assigned.body.history.action).toBe('ASSIGN');

    const renewed = await request(app)
      .post(`/api/salons/${salonA._id}/subscription/renew`)
      .set(authHeader(token))
      .send({});
    expect(renewed.status).toBe(200);
    expect(renewed.body.history.action).toBe('RENEW');

    const history = await request(app).get('/api/subscription/history').set(authHeader(token));
    expect(history.status).toBe(200);
    expect(history.body.history.length).toBeGreaterThanOrEqual(2);
  });

  test('Owner can access dashboard, appointments, clients, and subscription status', async () => {
    const { ownerA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);

    expect((await request(app).get('/api/dashboard').set(authHeader(token))).status).toBe(200);
    expect((await request(app).get('/api/appointments').set(authHeader(token))).status).toBe(200);
    expect((await request(app).get('/api/clients').set(authHeader(token))).status).toBe(200);
    expect((await request(app).get('/api/subscription/status').set(authHeader(token))).status).toBe(200);
  });

  test('Receptionist can view/create appointments and view clients', async () => {
    const { receptionistA, catalogA } = await twoSalonsReady();
    const token = await tokenFor(receptionistA);

    expect((await request(app).get('/api/appointments').set(authHeader(token))).status).toBe(200);
    expect((await request(app).get('/api/clients').set(authHeader(token))).status).toBe(200);

    const created = await request(app)
      .post('/api/appointments')
      .set(authHeader(token))
      .send({
        client: catalogA.clients[0]._id,
        service: catalogA.services[0]._id,
        staff: catalogA.staff[0]._id,
        date: '2026-08-27',
        startTime: '09:00',
      });
    expect(created.status).toBe(201);
  });

  test('Receptionist cannot access subscriptions, plans, or salon admin routes', async () => {
    const { receptionistA, salonA } = await twoSalonsReady();
    const token = await tokenFor(receptionistA);

    expect((await request(app).get('/api/subscription/status').set(authHeader(token))).status).toBe(403);
    expect((await request(app).get('/api/subscription/history').set(authHeader(token))).status).toBe(403);
    expect((await request(app).get('/api/plans').set(authHeader(token))).status).toBe(403);
    expect((await request(app).post('/api/plans').set(authHeader(token)).send({})).status).toBe(403);
    expect((await request(app).get('/api/salons').set(authHeader(token))).status).toBe(403);
    expect(
      (
        await request(app)
          .post(`/api/salons/${salonA._id}/subscription/assign`)
          .set(authHeader(token))
          .send({ planId: salonA._id })
      ).status
    ).toBe(403);
  });

  test('Owner cannot manage plans or Super Admin operations', async () => {
    const { ownerA, salonB } = await twoSalonsReady();
    const token = await tokenFor(ownerA);

    expect((await request(app).get('/api/plans').set(authHeader(token))).status).toBe(403);
    expect((await request(app).post('/api/plans').set(authHeader(token)).send({})).status).toBe(403);
    expect((await request(app).get('/api/salons').set(authHeader(token))).status).toBe(403);
    expect((await request(app).get('/api/subscription/history').set(authHeader(token))).status).toBe(403);
    expect(
      (
        await request(app)
          .post(`/api/salons/${salonB._id}/subscription/renew`)
          .set(authHeader(token))
          .send({})
      ).status
    ).toBe(403);
  });

  test('Receptionist cannot update appointment status (manage)', async () => {
    const ctx = await twoSalonsReady();
    const token = await tokenFor(ctx.receptionistA);
    const appt = await createAppointmentDoc(ctx.salonA, ctx.catalogA);

    const res = await request(app)
      .patch(`/api/appointments/${appt._id}`)
      .set(authHeader(token))
      .send({ status: 'CANCELLED' });
    expect(res.status).toBe(403);
  });

  test('Super Admin cannot access salon-scoped operational routes', async () => {
    const { admin } = await twoSalonsReady();
    const token = await tokenFor(admin);
    expect((await request(app).get('/api/dashboard').set(authHeader(token))).status).toBe(403);
    expect((await request(app).get('/api/appointments').set(authHeader(token))).status).toBe(403);
    expect((await request(app).get('/api/clients').set(authHeader(token))).status).toBe(403);
  });
});
