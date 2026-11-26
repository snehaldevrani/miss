const request = require('supertest');
const app = require('../../server/index');
require('./setup');

describe('Auth routes', () => {
  const creds = { name: 'Test User', email: 'test@example.com', password: 'Password123!' };

  test('POST /api/auth/register — creates account and returns token', async () => {
    const res = await request(app).post('/api/auth/register').send(creds);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(creds.email);
    expect(res.body.user.password).toBeUndefined();
  });

  test('POST /api/auth/register — rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send(creds);
    expect(res.status).toBe(409);
  });

  test('POST /api/auth/register — rejects missing fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'x@x.com' });
    expect(res.status).toBe(400);
  });

  test('POST /api/auth/login — returns token for valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/auth/login — rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  test('POST /api/auth/login — rejects unknown email', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@x.com', password: 'pass' });
    expect(res.status).toBe(404);
  });

  test('GET /api/auth/me — returns user when authenticated', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(creds.email);
  });

  test('GET /api/auth/me — rejects unauthenticated request', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
