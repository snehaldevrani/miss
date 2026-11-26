const request = require('supertest');
const app = require('../../server/index');
require('./setup');

let token, topoId;
const devices = [
  { id:'pc1',  type:'pc',     name:'PC',     ip:'192.168.1.10' },
  { id:'r1',   type:'router', name:'Router', ip:'192.168.1.1'  },
  { id:'srv1', type:'server', name:'Server', ip:'192.168.1.20' },
];
const links = [['pc1','r1'],['r1','srv1']];

beforeAll(async () => {
  await request(app).post('/api/auth/register').send({ name:'L', email:'lab@test.com', password:'Pass1234!' });
  const login = await request(app).post('/api/auth/login').send({ email:'lab@test.com', password:'Pass1234!' });
  token = login.body.token;
  const topo = await request(app).post('/api/topologies').set('Authorization', `Bearer ${token}`)
    .send({ name:'Lab Topo', description:'', devices, links, tags:[] });
  topoId = topo.body.item?._id;
});

describe('Lab routes', () => {
  test('POST /api/lab/trace — finds path and returns hopTimings', async () => {
    const res = await request(app).post('/api/lab/trace').set('Authorization', `Bearer ${token}`)
      .send({ devices, links, source:'pc1', destination:'srv1' });
    expect(res.status).toBe(200);
    expect(res.body.delivered).toBe(true);
    expect(res.body.hops).toBe(2);
    expect(Array.isArray(res.body.path)).toBe(true);
    expect(Array.isArray(res.body.hopTimings)).toBe(true);
    expect(res.body.hopTimings.length).toBe(3); // pc1 + r1 + srv1
    expect(res.body.durationMs).toBeGreaterThan(0);
  });

  test('POST /api/lab/trace — hop timings have correct shape', async () => {
    const res = await request(app).post('/api/lab/trace').set('Authorization', `Bearer ${token}`)
      .send({ devices, links, source:'pc1', destination:'srv1' });
    const hop = res.body.hopTimings[0];
    expect(hop.name).toBeDefined();
    expect(typeof hop.delay).toBe('number');
    expect(typeof hop.duration).toBe('number');
    expect(['success','slow']).toContain(hop.status);
  });

  test('POST /api/lab/trace — 404 for unreachable destination', async () => {
    const res = await request(app).post('/api/lab/trace').set('Authorization', `Bearer ${token}`)
      .send({ devices, links, source:'pc1', destination:'nowhere' });
    expect(res.status).toBe(404);
    expect(res.body.delivered).toBe(false);
  });

  test('POST /api/lab/trace — 404 when source does not exist', async () => {
    const res = await request(app).post('/api/lab/trace').set('Authorization', `Bearer ${token}`)
      .send({ devices, links, source:'ghost', destination:'srv1' });
    expect(res.status).toBe(404);
  });

  test('POST /api/lab/trace — requires auth', async () => {
    const res = await request(app).post('/api/lab/trace')
      .send({ devices, links, source:'pc1', destination:'srv1' });
    expect(res.status).toBe(401);
  });

  test('GET /api/lab/export/:id — streams topology JSON', async () => {
    if (!topoId) return;
    const res = await request(app).get(`/api/lab/export/${topoId}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    const body = JSON.parse(res.text);
    expect(body.name).toBe('Lab Topo');
    expect(Array.isArray(body.devices)).toBe(true);
    expect(Array.isArray(body.links)).toBe(true);
  });

  test('GET /api/lab/export/:id — 404 for missing topology', async () => {
    const res = await request(app).get('/api/lab/export/000000000000000000000000')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
