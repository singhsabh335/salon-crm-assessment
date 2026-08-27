const request = require('supertest');
const jwt = require('jsonwebtoken');
const {
  app,
  PASSWORD,
  twoSalonsReady,
  login,
  tokenFor,
  expiredToken,
  authHeader,
} = require('./helpers');

describe('AUTH', () => {
  test('valid login returns JWT with identity, role, and salonId', async () => {
    const { ownerA } = await twoSalonsReady();
    const res = await login(ownerA.email);
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(ownerA.email);
    expect(res.body.user.role).toBe('SALON_OWNER');
    expect(res.body.user.salonId).toBe(ownerA.salonId.toString());

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.userId).toBe(ownerA._id.toString());
    expect(decoded.role).toBe('SALON_OWNER');
    expect(decoded.salonId).toBe(ownerA.salonId.toString());
  });

  test('super admin login has null salonId', async () => {
    const { admin } = await twoSalonsReady();
    const res = await login(admin.email);
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('SUPER_ADMIN');
    expect(res.body.user.salonId).toBeNull();
  });

  test('invalid password', async () => {
    const { ownerA } = await twoSalonsReady();
    const res = await login(ownerA.email, 'WrongPassword1');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('INVALID_CREDENTIALS');
  });

  test('unknown user', async () => {
    const res = await login('nobody@saloncrm.test', PASSWORD);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('INVALID_CREDENTIALS');
  });

  test('missing JWT', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('MISSING_TOKEN');
  });

  test('invalid JWT', async () => {
    const res = await request(app)
      .get('/api/dashboard')
      .set(authHeader('not-a-real-token'));
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('INVALID_TOKEN');
  });

  test('expired JWT', async () => {
    const { ownerA } = await twoSalonsReady();
    const res = await request(app)
      .get('/api/dashboard')
      .set(authHeader(expiredToken(ownerA)));
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('TOKEN_EXPIRED');
  });

  test('valid token can call /api/auth/me', async () => {
    const { receptionistA } = await twoSalonsReady();
    const token = await tokenFor(receptionistA);
    const res = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('RECEPTIONIST');
  });
});
