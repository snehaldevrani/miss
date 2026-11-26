const request = require('supertest');
const app = require('../../server/index');
require('./setup');

let token;
const topo = {
  name: 'Test Network', description: 'A test topology',
  devices: [
    { id: 'pc1', type: 'pc',     name: 'PC',     ip: '192.168.1.10' },
    { id: 'r1',  type: 'router', name: 'Router', ip: '192.168.1.1'  },
    { id: 'srv1',type: 'server', name: 'Server', ip: '192.168.1.20' },
  ],
  links: [['pc1','r1'],['r1','srv1']],
  tags: ['test'],
};

beforeAll(async () => {
  await request(app).post('/api/auth/register').send({ name:'T', email:'topo@test.com', password:'Pass1234!' });
  const login = await request(app).post('/api/auth/login').send({ email:'topo@test.com', password:'Pass1234!' });
  token = login.body.token;
});

describe('Topology CRUD', () => {
  let id;

  test('POST /api/topologies — creates topology', async () => {
    const res = await request(app).post('/api/topologies').set('Authorization', `Bearer ${token}`).send(topo);
    expect(res.status).toBe(201);
    expect(res.body.item._id).toBeDefined();
    id = res.body.item._id;
  });

  test('GET /api/topologies — returns paginated list', async () => {
    const res = await request(app).get('/api/topologies?page=1&limit=5').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  test('GET /api/topologies — text search returns matching topology', async () => {
    const res = await request(app).get('/api/topologies?q=Test+Network').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.items.some(t => t.name === 'Test Network')).toBe(true);
  });

  test('GET /api/topologies/:id — returns single topology', async () => {
    const res = await request(app).get(`/api/topologies/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.item.name).toBe('Test Network');
    expect(Array.isArray(res.body.item.devices)).toBe(true);
  });

  test('GET /api/topologies/:id — 404 for another user\'s topology', async () => {
    // other user cannot see this topology
    await request(app).post('/api/auth/register').send({ name:'O', email:'other@test.com', password:'Pass1234!' });
    const otherLogin = await request(app).post('/api/auth/login').send({ email:'other@test.com', password:'Pass1234!' });
    const res = await request(app).get(`/api/topologies/${id}`).set('Authorization', `Bearer ${otherLogin.body.token}`);
    expect(res.status).toBe(404);
  });

  test('PUT /api/topologies/:id — updates topology', async () => {
    const res = await request(app).put(`/api/topologies/${id}`).set('Authorization', `Bearer ${token}`)
      .send({ ...topo, name: 'Updated Network' });
    expect(res.status).toBe(200);
    expect(res.body.item.name).toBe('Updated Network');
  });

  test('DELETE /api/topologies/:id — deletes topology', async () => {
    const del = await request(app).delete(`/api/topologies/${id}`).set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
    const check = await request(app).get(`/api/topologies/${id}`).set('Authorization', `Bearer ${token}`);
    expect(check.status).toBe(404);
  });

  test('GET /api/topologies — requires auth', async () => {
    const res = await request(app).get('/api/topologies');
    expect(res.status).toBe(401);
  });
});
