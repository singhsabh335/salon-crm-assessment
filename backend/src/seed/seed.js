const mongoose = require('mongoose');
const { connectDb, disconnectDb } = require('../config/db');
const env = require('../config/env');
const { ROLES, APPOINTMENT_STATUS, SERVICE_DURATIONS_MINUTES } = require('../config/constants');
const { getTodayDateString } = require('../utils/time');
const User = require('../models/User');
const Salon = require('../models/Salon');
const Plan = require('../models/Plan');
const SubscriptionHistory = require('../models/SubscriptionHistory');
const Client = require('../models/Client');
const Staff = require('../models/Staff');
const Service = require('../models/Service');
const Appointment = require('../models/Appointment');
const Attendance = require('../models/Attendance');
const subscriptionService = require('../services/subscriptionService');

const PASSWORD = 'Password123!';

async function reset() {
  const collections = [
    User,
    Salon,
    Plan,
    SubscriptionHistory,
    Client,
    Staff,
    Service,
    Appointment,
    Attendance,
  ];
  await Promise.all(collections.map((model) => model.deleteMany({})));
}

async function seed() {
  await connectDb();
  await reset();

  const starter = await Plan.create({
    name: 'Starter',
    price: 999,
    durationInDays: 30,
    maxStaff: 5,
    maxAppointments: 80,
  });
  const professional = await Plan.create({
    name: 'Professional',
    price: 2499,
    durationInDays: 30,
    maxStaff: 12,
    maxAppointments: 250,
  });
  await Plan.create({
    name: 'Premium',
    price: 4999,
    durationInDays: 90,
    maxStaff: 25,
    maxAppointments: 1000,
  });

  const glow = await Salon.create({
    name: 'Glow Hair Studio',
    latitude: 28.6315,
    longitude: 77.2167,
    allowedRadius: 200,
  });
  const luxe = await Salon.create({
    name: 'Luxe Beauty Lounge',
    latitude: 19.0596,
    longitude: 72.8295,
    allowedRadius: 150,
  });

  await subscriptionService.assignPlan(glow._id, starter._id);
  await subscriptionService.assignPlan(luxe._id, professional._id);

  const superAdmin = await User.create({
    name: 'Asha Rao',
    email: 'superadmin@saloncrm.test',
    password: PASSWORD,
    role: ROLES.SUPER_ADMIN,
  });

  const glowOwner = await User.create({
    name: 'Meera Kapoor',
    email: 'owner.glow@saloncrm.test',
    password: PASSWORD,
    role: ROLES.SALON_OWNER,
    salonId: glow._id,
  });
  const glowReceptionist = await User.create({
    name: 'Rahul Verma',
    email: 'receptionist.glow@saloncrm.test',
    password: PASSWORD,
    role: ROLES.RECEPTIONIST,
    salonId: glow._id,
  });
  const luxeOwner = await User.create({
    name: 'Nina Dsouza',
    email: 'owner.luxe@saloncrm.test',
    password: PASSWORD,
    role: ROLES.SALON_OWNER,
    salonId: luxe._id,
  });
  await User.create({
    name: 'Farhan Ali',
    email: 'receptionist.luxe@saloncrm.test',
    password: PASSWORD,
    role: ROLES.RECEPTIONIST,
    salonId: luxe._id,
  });

  async function seedSalonCatalog(salon) {
    const staff = await Staff.create([
      { name: 'Priya Nair', roleTitle: 'Senior Stylist', salonId: salon._id },
      { name: 'Arjun Shah', roleTitle: 'Color Specialist', salonId: salon._id },
      { name: 'Sana Iqbal', roleTitle: 'Esthetician', salonId: salon._id },
    ]);
    const services = await Service.create([
      {
        name: 'Haircut',
        durationInMinutes: SERVICE_DURATIONS_MINUTES.Haircut,
        price: 500,
        salonId: salon._id,
      },
      {
        name: 'Facial',
        durationInMinutes: SERVICE_DURATIONS_MINUTES.Facial,
        price: 1200,
        salonId: salon._id,
      },
      {
        name: 'Hair Color',
        durationInMinutes: SERVICE_DURATIONS_MINUTES['Hair Color'],
        price: 2500,
        salonId: salon._id,
      },
    ]);
    const clients = await Client.create([
      { name: 'Ananya Sharma', phone: '9810000001', email: 'ananya@example.com', salonId: salon._id },
      { name: 'Vikram Joshi', phone: '9810000002', email: 'vikram@example.com', salonId: salon._id },
      { name: 'Kavya Menon', phone: '9810000003', email: 'kavya@example.com', salonId: salon._id },
    ]);
    return { staff, services, clients };
  }

  const glowCatalog = await seedSalonCatalog(glow);
  const luxeCatalog = await seedSalonCatalog(luxe);

  const today = getTodayDateString();

  await Appointment.create([
    {
      client: glowCatalog.clients[0]._id,
      service: glowCatalog.services[0]._id,
      staff: glowCatalog.staff[0]._id,
      date: today,
      startTime: '10:00',
      endTime: '10:30',
      status: APPOINTMENT_STATUS.CONFIRMED,
      salonId: glow._id,
    },
    {
      client: glowCatalog.clients[1]._id,
      service: glowCatalog.services[1]._id,
      staff: glowCatalog.staff[2]._id,
      date: today,
      startTime: '11:00',
      endTime: '12:00',
      status: APPOINTMENT_STATUS.PENDING,
      salonId: glow._id,
    },
    {
      client: luxeCatalog.clients[0]._id,
      service: luxeCatalog.services[2]._id,
      staff: luxeCatalog.staff[1]._id,
      date: today,
      startTime: '14:00',
      endTime: '16:00',
      status: APPOINTMENT_STATUS.CONFIRMED,
      salonId: luxe._id,
    },
  ]);

  await Attendance.create({
    userId: glowReceptionist._id,
    salonId: glow._id,
    latitude: glow.latitude,
    longitude: glow.longitude,
    distance: 0,
    timestamp: new Date(),
  });

  console.log('Seed complete.\n');
  console.log(`MongoDB: ${env.mongodbUri}`);
  console.log('Password for all seed users: Password123!\n');
  console.log('SUPER_ADMIN     superadmin@saloncrm.test');
  console.log('SALON_OWNER     owner.glow@saloncrm.test   (Glow Hair Studio)');
  console.log('RECEPTIONIST    receptionist.glow@saloncrm.test');
  console.log('SALON_OWNER     owner.luxe@saloncrm.test   (Luxe Beauty Lounge)');
  console.log('RECEPTIONIST    receptionist.luxe@saloncrm.test');
  console.log(`\nGlow check-in coordinates: ${glow.latitude}, ${glow.longitude} (radius ${glow.allowedRadius}m)`);
  console.log(`Luxe check-in coordinates: ${luxe.latitude}, ${luxe.longitude} (radius ${luxe.allowedRadius}m)`);
  console.log(`Users created: ${superAdmin.email}, ${glowOwner.email}, ${luxeOwner.email}`);

  await disconnectDb();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
