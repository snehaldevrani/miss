const request = require('supertest');
const app = require('../../server/index');
require('./setup');

let token;
const devices = [
  { id:'pc1',  type:'pc',     name:'PC',     ip:'192.168.1.10' },
  { id:'r1',   type:'router', name:'Router', ip:'192.168.1.1'  },
  { id:'srv1', type:'server', name:'Server', ip:'192.168.1.20' },
];
const links = [['pc1','r1'],['r1','srv1']];

beforeAll(async () => {
  await request(app).post('/api/auth/register').send({ name:'A', email:'analytics@test.com', password:'Pass1234!' });
  const login = await request(app).post('/api/auth/login').send({ email:'analytics@test.com', password:'Pass1234!' });
  token = login.body.token;
  // seed 5 traces: 3 success, 2 failure
  for (let i = 0; i < 5; i++) {
    await request(app).post('/api/lab/trace').set('Authorization', `Bearer ${token}`)
      .send({ devices, links, source:'pc1', destination: i % 2 === 0 ? 'srv1' : 'nowhere' });
  }
});

describe('Analytics route', () => {
  test('GET /api/analytics — returns 200 with correct shape', async () => {
    const res = await request(app).get('/api/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const d = res.body;
    expect(d.summary).toBeDefined();
    expect(typeof d.summary.errorRate).toBe('number');
    expect(typeof d.summary.errors).toBe('number');
    expect(typeof d.summary.hops).toBe('number');
    expect(Array.isArray(d.errorRateSeries)).toBe(true);
    expect(Array.isArray(d.latencySeries)).toBe(true);
    expect(Array.isArray(d.throughputSeries)).toBe(true);
    expect(Array.isArray(d.waterfall)).toBe(true);
    expect(Array.isArray(d.errorsByType)).toBe(true);
    expect(Array.isArray(d.topDevices)).toBe(true);
    expect(Array.isArray(d.correlationPath)).toBe(true);
    expect(d.sessionId).toBeDefined();
    expect(['OK','ERROR','NO DATA']).toContain(d.status);
  });

  test('GET /api/analytics — reflects actual failures in error rate', async () => {
    const res = await request(app).get('/api/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.body.summary.errors).toBeGreaterThan(0);
    expect(res.body.summary.errorRate).toBeGreaterThan(0);
    expect(res.body.status).toBe('ERROR');
  });

  test('GET /api/analytics — waterfall populated from successful trace', async () => {
    const res = await request(app).get('/api/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.body.waterfall.length).toBeGreaterThan(0);
    const hop = res.body.waterfall[0];
    expect(hop.name).toBeDefined();
    expect(typeof hop.d).toBe('number');
    expect(typeof hop.len).toBe('number');
    expect(['success','slow','error']).toContain(hop.s);
  });

  test('GET /api/analytics — latestHop present when traces exist', async () => {
    const res = await request(app).get('/api/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.body.latestHop).not.toBeNull();
    expect(res.body.latestHop.name).toBeDefined();
    expect(res.body.latestHop.duration).toBeDefined();
  });

  test('GET /api/analytics — ok count never negative', async () => {
    const res = await request(app).get('/api/analytics').set('Authorization', `Bearer ${token}`);
    const okEntry = res.body.errorsByType.find(e => e.type === 'Delivered OK');
    if (okEntry) expect(okEntry.count).toBeGreaterThanOrEqual(0);
  });

  test('GET /api/analytics — requires auth', async () => {
    const res = await request(app).get('/api/analytics');
    expect(res.status).toBe(401);
  });
});
