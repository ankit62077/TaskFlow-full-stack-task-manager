const { port, nodeEnv } = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  await connectDB();
  app.listen(port, () => console.log(`TaskFlow API running on http://localhost:${port} (${nodeEnv})`));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
