import 'dotenv/config';

process.env.NODE_ENV = 'test';
// Unit tests do not need real values; integration tests need DATABASE_URL from server/.env.
process.env.JWT_SECRET ??= 'test-secret-test-secret-test-secret-0000';
process.env.DATABASE_URL ??= 'postgresql://unused';
