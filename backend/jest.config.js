/** Jest configuration for the backend test suite. */
module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js', '!src/seed.js'],
  coverageReporters: ['text', 'text-summary', 'html'],
  testTimeout: 30000,
};
