const testMongoUri = 'mongodb://127.0.0.1:27017/supportflow_test';

process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.CLIENT_ORIGIN = 'http://127.0.0.1:5173';
process.env.MONGO_URI = testMongoUri;
process.env.JWT_SECRET = 'supportflow-automated-test-secret-only-123456';
process.env.JWT_EXPIRES_IN = '15m';

// Fail closed if the test database is ever changed accidentally.
const databaseName = new URL(testMongoUri).pathname.slice(1);

if (databaseName !== 'supportflow_test') {
  throw new Error('Tests must use the dedicated supportflow_test database');
}