const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const planRoutes = require('./routes/planRoutes');
const salonRoutes = require('./routes/salonRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const clientRoutes = require('./routes/clientRoutes');
const staffRoutes = require('./routes/staffRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(','),
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => {
    res.json({
      name: 'Salon CRM API',
      status: 'ok',
      health: '/health',
      login: { method: 'POST', path: '/api/auth/login' },
      docs: 'See README.md for the full API list, roles, and seed credentials.',
    });
  });

  app.get('/health', (req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/plans', planRoutes);
  app.use('/api/salons', salonRoutes);
  app.use('/api/subscription', subscriptionRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/clients', clientRoutes);
  app.use('/api/staff', staffRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  // PDF specifies POST /attendance/check-in (also available under /api).
  app.use('/attendance', attendanceRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
