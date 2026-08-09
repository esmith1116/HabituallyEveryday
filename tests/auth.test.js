const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { startTestDb, stopTestDb, clearTestDb } = require('./helpers/testDb');

let app;

before(async () => {
  await startTestDb();
  app = require('../src/app');
});

after(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

describe('POST /api/auth/signup', () => {
  test('creates a new account and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'alice@example.com', password: 'hunter2pass' });

    assert.equal(res.status, 201);
    assert.equal(typeof res.body.token, 'string');
    assert.equal(res.body.user.email, 'alice@example.com');
  });

  test('rejects a missing password', async () => {
    const res = await request(app).post('/api/auth/signup').send({ email: 'alice@example.com' });
    assert.equal(res.status, 400);
  });

  test('rejects a duplicate email', async () => {
    await request(app).post('/api/auth/signup').send({ email: 'alice@example.com', password: 'hunter2pass' });
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'alice@example.com', password: 'anotherpass' });
    assert.equal(res.status, 400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/signup').send({ email: 'alice@example.com', password: 'hunter2pass' });
  });

  test('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'hunter2pass' });

    assert.equal(res.status, 200);
    assert.equal(typeof res.body.token, 'string');
  });

  test('rejects the wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrong' });
    assert.equal(res.status, 401);
  });

  test('rejects an unknown email', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'x' });
    assert.equal(res.status, 401);
  });
});

describe('protected routes', () => {
  test('reject a request with no token', async () => {
    const res = await request(app).get('/api/habits');
    assert.equal(res.status, 401);
  });

  test('reject a request with a malformed token', async () => {
    const res = await request(app).get('/api/habits').set('Authorization', 'Bearer not-a-real-token');
    assert.equal(res.status, 401);
  });
});
