module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/server/__tests__/**/*.test.js'],
  testTimeout: 30000,
  forceExit: true, // prevent Jest hanging on open MongoDB connections
};
