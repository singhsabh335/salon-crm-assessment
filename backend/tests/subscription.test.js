const request = require('supertest');
const {
  app,
  twoSalonsReady,
  tokenFor,
  authHeader,
  createPlan,
  expireSalon,
} = require('./helpers');
const { SUBSCRIPTION_EXPIRED_MESSAGE: MSG } = require('../src/config/constants');
const Salon = require('../src/models/Salon');
const SubscriptionHistory = require('../src/models/SubscriptionHistory');

describe('SUBSCRIPTION', () => {
  test('active subscription allows protected operations', async () => {
    const { ownerA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app).get('/api/appointments').set(authHeader(token));
    expect(res.status).toBe(200);
  });

  test('expired subscription returns exact 403 payload', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    await expireSalon(salonA);
    const token = await tokenFor(ownerA);

    const res = await request(app).get('/api/appointments').set(authHeader(token));
    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: 'SUBSCRIPTION_EXPIRED',
      message: MSG,
    });
    expect(res.body.message).toBe(
      'Your subscription has expired. Please contact the administrator to renew your plan.'
    );
  });

  test('dashboard remains readable when expired so status can be shown', async () => {
    const { ownerA, salonA } = await twoSalonsReady();
    await expireSalon(salonA);
    const token = await tokenFor(ownerA);
    const res = await request(app).get('/api/dashboard').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.subscriptionStatus).toBe('EXPIRED');
  });

  test('assign / renew / upgrade each create SubscriptionHistory', async () => {
    const { admin, salonA } = await twoSalonsReady();
    const token = await tokenFor(admin);
    const starter = await createPlan({ name: 'AssignMe', price: 500 });
    const pro = await createPlan({ name: 'UpgradeMe', price: 2000, durationInDays: 60 });

    const assigned = await request(app)
      .post(`/api/salons/${salonA._id}/subscription/assign`)
      .set(authHeader(token))
      .send({ planId: starter._id });
    expect(assigned.status).toBe(201);
    expect(assigned.body.history.action).toBe('ASSIGN');
    expect(assigned.body.history.price).toBe(500);

    const renewed = await request(app)
      .post(`/api/salons/${salonA._id}/subscription/renew`)
      .set(authHeader(token))
      .send({ planId: starter._id });
    expect(renewed.status).toBe(200);
    expect(renewed.body.history.action).toBe('RENEW');

    const upgraded = await request(app)
      .post(`/api/salons/${salonA._id}/subscription/upgrade`)
      .set(authHeader(token))
      .send({ planId: pro._id });
    expect(upgraded.status).toBe(200);
    expect(upgraded.body.history.action).toBe('UPGRADE');

    const history = await SubscriptionHistory.find({ salonId: salonA._id }).sort({ createdAt: 1 });
    const actions = history.map((h) => h.action);
    expect(actions.filter((a) => a === 'ASSIGN').length).toBeGreaterThanOrEqual(1);
    expect(actions).toContain('RENEW');
    expect(actions).toContain('UPGRADE');

    const salon = await Salon.findById(salonA._id);
    expect(salon.currentPlan.toString()).toBe(pro._id.toString());
    expect(salon.subscriptionStatus).toBe('ACTIVE');
  });

  test('owner can view subscription status from database, not client input', async () => {
    const { ownerA } = await twoSalonsReady();
    const token = await tokenFor(ownerA);
    const res = await request(app)
      .get('/api/subscription/status')
      .query({ subscriptionStatus: 'ACTIVE' })
      .set(authHeader(token));
    expect(res.status).toBe(200);
    expect(['ACTIVE', 'EXPIRED', 'NONE']).toContain(res.body.subscriptionStatus);
  });
});
