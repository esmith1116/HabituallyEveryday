const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { startTestDb, stopTestDb, clearTestDb } = require('./helpers/testDb');

let app;
let token;

before(async () => {
  await startTestDb();
  app = require('../src/app');
});

after(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearTestDb();
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'alice@example.com', password: 'hunter2pass' });
  token = res.body.token;
});

async function signupOther() {
  const res = await request(app).post('/api/auth/signup').send({ email: 'bob@example.com', password: 'swordfishpass' });
  return res.body.token;
}

describe('POST /api/habits', () => {
  test('creates a habit for the authenticated user', async () => {
    const res = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Read', frequency: 'daily', targetDays: ['Mon', 'Wed'] });

    assert.equal(res.status, 201);
    assert.equal(res.body.name, 'Read');
    assert.equal(res.body.frequency, 'daily');
    assert.ok(!('currentStreak' in res.body));
  });

  test('rejects a missing name', async () => {
    const res = await request(app).post('/api/habits').set('Authorization', `Bearer ${token}`).send({ frequency: 'daily' });
    assert.equal(res.status, 400);
  });

  test('rejects an invalid frequency', async () => {
    const res = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Bad', frequency: 'yearly' });
    assert.equal(res.status, 400);
  });
});

describe('GET /api/habits', () => {
  test("lists only the authenticated user's habits", async () => {
    await request(app).post('/api/habits').set('Authorization', `Bearer ${token}`).send({ name: 'Read' });

    const otherToken = await signupOther();
    await request(app).post('/api/habits').set('Authorization', `Bearer ${otherToken}`).send({ name: "Bob's habit" });

    const res = await request(app).get('/api/habits').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].name, 'Read');
  });
});

describe('GET /api/habits/:id', () => {
  test('returns a single habit owned by the caller', async () => {
    const created = await request(app).post('/api/habits').set('Authorization', `Bearer ${token}`).send({ name: 'Read' });
    const res = await request(app).get(`/api/habits/${created.body._id}`).set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body._id, created.body._id);
  });

  test("returns 404 for another user's habit", async () => {
    const created = await request(app).post('/api/habits').set('Authorization', `Bearer ${token}`).send({ name: 'Read' });
    const otherToken = await signupOther();

    const res = await request(app).get(`/api/habits/${created.body._id}`).set('Authorization', `Bearer ${otherToken}`);
    assert.equal(res.status, 404);
  });

  test('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/habits/not-a-valid-id').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 400);
  });
});

describe('PUT /api/habits/:id', () => {
  test('updates a habit owned by the caller', async () => {
    const created = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Read', frequency: 'daily' });

    const res = await request(app)
      .put(`/api/habits/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Read daily', frequency: 'weekly' });

    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Read daily');
    assert.equal(res.body.frequency, 'weekly');
  });

  test("rejects updating another user's habit", async () => {
    const created = await request(app).post('/api/habits').set('Authorization', `Bearer ${token}`).send({ name: 'Read' });
    const otherToken = await signupOther();

    const res = await request(app)
      .put(`/api/habits/${created.body._id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ name: 'hacked' });
    assert.equal(res.status, 404);
  });
});

describe('DELETE /api/habits/:id', () => {
  test('deletes a habit owned by the caller', async () => {
    const created = await request(app).post('/api/habits').set('Authorization', `Bearer ${token}`).send({ name: 'Read' });

    const res = await request(app).delete(`/api/habits/${created.body._id}`).set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 204);

    const getRes = await request(app).get(`/api/habits/${created.body._id}`).set('Authorization', `Bearer ${token}`);
    assert.equal(getRes.status, 404);
  });

  test("rejects deleting another user's habit", async () => {
    const created = await request(app).post('/api/habits').set('Authorization', `Bearer ${token}`).send({ name: 'Read' });
    const otherToken = await signupOther();

    const res = await request(app).delete(`/api/habits/${created.body._id}`).set('Authorization', `Bearer ${otherToken}`);
    assert.equal(res.status, 404);
  });
});
