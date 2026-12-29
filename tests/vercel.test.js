const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { startTestDb, stopTestDb } = require('./helpers/testDb');

let handler;

before(async () => {
  await startTestDb();
  handler = require('../api/index');
});

after(async () => {
  await stopTestDb();
});

test('the Vercel function serves signup and login', async () => {
  const credentials = { email: 'alice@example.com', password: 'hunter2pass' };

  const signup = await request(handler).post('/api/auth/signup').send(credentials);
  assert.equal(signup.status, 201);

  const login = await request(handler).post('/api/auth/login').send(credentials);
  assert.equal(login.status, 200);
  assert.equal(typeof login.body.token, 'string');
});

test('the Vercel function keeps protected routes protected', async () => {
  const res = await request(handler).get('/api/habits');
  assert.equal(res.status, 401);
});
