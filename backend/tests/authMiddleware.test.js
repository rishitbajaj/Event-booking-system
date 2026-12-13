const jwt = require('jsonwebtoken');
const { authenticate, requireAdmin } = require('../src/middleware/auth');
const User = require('../src/models/User');

/** Runs an Express-style middleware and resolves with whatever is passed to next(). */
function run(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (err) => resolve(err));
  });
}

describe('authenticate middleware', () => {
  it('rejects a request without an Authorization header', async () => {
    const err = await run(authenticate, { headers: {} });
    expect(err.statusCode).toBe(401);
  });

  it('rejects a malformed or tampered token', async () => {
    const err = await run(authenticate, { headers: { authorization: 'Bearer garbage' } });
    expect(err.statusCode).toBe(401);
  });

  it('rejects a token for a user that no longer exists', async () => {
    const token = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET);
    const err = await run(authenticate, { headers: { authorization: `Bearer ${token}` } });
    expect(err.statusCode).toBe(401);
  });

  it('attaches the user to the request for a valid token', async () => {
    const user = await User.create({ name: 'A', email: 'a@b.com', passwordHash: 'x' });
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };

    const err = await run(authenticate, req);

    expect(err).toBeUndefined();
    expect(req.user).toMatchObject({ id: user.id, role: 'user' });
  });
});

describe('requireAdmin middleware', () => {
  it('blocks non-admin users with 403', async () => {
    const err = await run(requireAdmin, { user: { role: 'user' } });
    expect(err.statusCode).toBe(403);
  });

  it('lets admins through', async () => {
    const err = await run(requireAdmin, { user: { role: 'admin' } });
    expect(err).toBeUndefined();
  });
});
