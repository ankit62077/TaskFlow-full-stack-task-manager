// Fills the database with a demo account and sample tasks.
// Run with:  npm run seed
// Re-running is safe: it replaces ONLY the demo user and that user's tasks.
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const { DEMO_USER, buildSampleTasks } = require('./sampleData');

async function seed() {
  await connectDB();

  const existing = await User.findOne({ email: DEMO_USER.email });
  if (existing) {
    await Task.deleteMany({ user: existing._id });
    await User.deleteOne({ _id: existing._id });
  }

  const user = await User.create(DEMO_USER); // password gets hashed by the model
  const tasks = buildSampleTasks().map((t) => ({
    ...t,
    user: user._id,
    completedAt: t.status === 'completed' ? new Date() : null,
  }));
  await Task.insertMany(tasks);

  console.log(`Seeded demo user and ${tasks.length} tasks.`);
  console.log(`Login with  ${DEMO_USER.email}  /  ${DEMO_USER.password}`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
