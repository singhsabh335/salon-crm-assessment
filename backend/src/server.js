const env = require('./config/env');
const { connectDb } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  await connectDb();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Salon CRM API listening on port ${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
