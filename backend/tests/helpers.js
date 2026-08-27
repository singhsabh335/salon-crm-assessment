const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const Salon = require('../src/models/Salon');
const Plan = require('../src/models/Plan');
const Client = require('../src/models/Client');
const Staff = require('../src/models/Staff');
const Service = require('../src/models/Service');
const Appointment = require('../src/models/Appointment');
const { ROLES, APPOINTMENT_STATUS, SERVICE_DURATIONS_MINUTES } = require('../src/config/constants');
const subscriptionService = require('../src/services/subscriptionService');

const app = createApp();
const PASSWORD = 'Password123!';

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

async function login(email, password = PASSWORD) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res;
}

async function createPlan(overrides = {}) {
  return Plan.create({
    name: overrides.name || `Plan ${Date.now()}-${Math.random()}`,
    price: overrides.price ?? 999,
    durationInDays: overrides.durationInDays ?? 30,
    maxStaff: overrides.maxStaff ?? 10,
    maxAppointments: overrides.maxAppointments ?? 100,
  });
}

async function createSalon(overrides = {}) {
  return Salon.create({
    name: overrides.name || `Salon ${Date.now()}`,
    latitude: overrides.latitude ?? 28.6315,
    longitude: overrides.longitude ?? 77.2167,
    allowedRadius: overrides.allowedRadius ?? 200,
    ...overrides,
  });
}

async function assignPlan(salon, plan) {
  return subscriptionService.assignPlan(salon._id, plan._id);
}

async function expireSalon(salon) {
  const fresh = await Salon.findById(salon._id);
  fresh.subscriptionEndDate = new Date(Date.now() - 60 * 1000);
  await fresh.save();
  return fresh;
}

async function createUser({ role, salonId, email, name }) {
  return User.create({
    name: name || role,
    email: email || `${role.toLowerCase()}.${Date.now()}@saloncrm.test`,
    password: PASSWORD,
    role,
    salonId: role === ROLES.SUPER_ADMIN ? null : salonId,
  });
}

async function catalog(salon) {
  const staff = await Staff.create([
    { name: 'Priya Nair', roleTitle: 'Stylist', salonId: salon._id },
    { name: 'Arjun Shah', roleTitle: 'Colorist', salonId: salon._id },
  ]);
  const services = await Service.create([
    { name: 'Haircut', durationInMinutes: SERVICE_DURATIONS_MINUTES.Haircut, price: 500, salonId: salon._id },
    { name: 'Facial', durationInMinutes: SERVICE_DURATIONS_MINUTES.Facial, price: 1200, salonId: salon._id },
    { name: 'Hair Color', durationInMinutes: SERVICE_DURATIONS_MINUTES['Hair Color'], price: 2500, salonId: salon._id },
  ]);
  const clients = await Client.create([
    { name: 'Ananya Sharma', phone: '9810000001', salonId: salon._id },
    { name: 'Vikram Joshi', phone: '9810000002', salonId: salon._id },
  ]);
  return { staff, services, clients };
}

async function twoSalonsReady() {
  const plan = await createPlan({ name: `Shared ${Date.now()}` });
  const salonA = await createSalon({ name: 'Glow Hair Studio' });
  const salonB = await createSalon({
    name: 'Luxe Beauty Lounge',
    latitude: 19.0596,
    longitude: 72.8295,
    allowedRadius: 150,
  });
  await assignPlan(salonA, plan);
  await assignPlan(salonB, plan);
  await salonA.populate('currentPlan');
  await salonB.populate('currentPlan');
  salonA.subscriptionStatus = 'ACTIVE';
  salonB.subscriptionStatus = 'ACTIVE';

  const admin = await createUser({
    role: ROLES.SUPER_ADMIN,
    email: `admin.${Date.now()}@saloncrm.test`,
    name: 'Super Admin',
  });
  const ownerA = await createUser({
    role: ROLES.SALON_OWNER,
    salonId: salonA._id,
    email: `owner.a.${Date.now()}@saloncrm.test`,
    name: 'Owner A',
  });
  const receptionistA = await createUser({
    role: ROLES.RECEPTIONIST,
    salonId: salonA._id,
    email: `rec.a.${Date.now()}@saloncrm.test`,
    name: 'Receptionist A',
  });
  const ownerB = await createUser({
    role: ROLES.SALON_OWNER,
    salonId: salonB._id,
    email: `owner.b.${Date.now()}@saloncrm.test`,
    name: 'Owner B',
  });

  const catalogA = await catalog(salonA);
  const catalogB = await catalog(salonB);

  return {
    plan,
    salonA,
    salonB,
    admin,
    ownerA,
    receptionistA,
    ownerB,
    catalogA,
    catalogB,
  };
}

async function tokenFor(user) {
  const res = await login(user.email);
  return res.body.token;
}

function expiredToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      salonId: user.salonId ? user.salonId.toString() : null,
    },
    process.env.JWT_SECRET,
    { expiresIn: '-1s' }
  );
}

async function createAppointmentDoc(salon, catalog, overrides = {}) {
  return Appointment.create({
    client: overrides.client || catalog.clients[0]._id,
    service: overrides.service || catalog.services[0]._id,
    staff: overrides.staff || catalog.staff[0]._id,
    date: overrides.date || '2026-08-27',
    startTime: overrides.startTime || '10:00',
    endTime: overrides.endTime || '10:30',
    status: overrides.status || APPOINTMENT_STATUS.CONFIRMED,
    salonId: salon._id,
  });
}

module.exports = {
  app,
  PASSWORD,
  authHeader,
  login,
  createPlan,
  createSalon,
  assignPlan,
  expireSalon,
  createUser,
  catalog,
  twoSalonsReady,
  tokenFor,
  expiredToken,
  createAppointmentDoc,
};
