/**
 * Test harness: every test file gets an isolated MongoDB instance
 * (mongodb-memory-server). The in-memory server is used ONLY for tests;
 * the application itself connects to a real MongoDB via MONGO_URI.
 */
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
// Integration suites make many auth calls from one IP; the limiter itself is tested explicitly.
process.env.AUTH_RATE_LIMIT_MAX = process.env.AUTH_RATE_LIMIT_MAX || '10000';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri(), {
    // The MongoDB driver loads `os` via dynamic import(), which Jest's CommonJS
    // sandbox does not support; without this the handshake metadata is silently
    // dropped and the server rejects the connection. Inject it explicitly.
    runtimeAdapters: { os: require('os') },
  });
});

afterEach(async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});
