const mongoose = require('mongoose');
const connectDB = require('../config/db');

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  // don't close — forceExit in jest.config.js handles process cleanup
});
