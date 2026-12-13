const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { createApp } = require('../src/app');

describe('Security hardening', () => {
  it('sets standard security headers', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rate-limits repeated auth attempts with 429', async () => {
    const app = createApp({ authRateLimit: { windowMs: 60_000, max: 2 } });
    const attempt = () => request(app).post('/api/auth/login').send({ email: 'x@y.com', password: 'wrong-pass' });

    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(401);
    const blocked = await attempt();

    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/too many/i);
  });

  it('does not rate-limit non-auth routes', async () => {
    const app = createApp({ authRateLimit: { windowMs: 60_000, max: 1 } });
    for (let i = 0; i < 3; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      expect((await request(app).get('/api/health')).status).toBe(200);
    }
  });

  it('rejects oversized JSON bodies with 413', async () => {
    const res = await request(createApp())
      .post('/api/auth/register')
      .send({ name: 'x'.repeat(20_000), email: 'a@b.com', password: 'secret123' });
    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/too large/i);
  });
});

describe('Serving the built SPA (single-service deployment)', () => {
  let clientDir;

  beforeAll(() => {
    clientDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tixly-client-'));
    fs.writeFileSync(path.join(clientDir, 'index.html'), '<html><body>tixly-spa</body></html>');
    fs.writeFileSync(path.join(clientDir, 'app.js'), 'console.log("asset")');
  });

  afterAll(() => fs.rmSync(clientDir, { recursive: true, force: true }));

  it('serves static assets', async () => {
    const res = await request(createApp({ clientDir })).get('/app.js');
    expect(res.status).toBe(200);
    expect(res.text).toContain('asset');
  });

  it('falls back to index.html for client-side routes', async () => {
    const res = await request(createApp({ clientDir })).get('/bookings');
    expect(res.status).toBe(200);
    expect(res.text).toContain('tixly-spa');
  });

  it('still returns JSON 404 for unknown API routes', async () => {
    const res = await request(createApp({ clientDir })).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});
