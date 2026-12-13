const users = require('../repositories/userRepository');
const { verifyToken } = require('../services/tokenService');
const { UnauthorizedError, ForbiddenError } = require('../errors/AppError');

/**
 * Requires a valid "Authorization: Bearer <jwt>" header and attaches the
 * current user ({ id, name, email, role }) to req.user. The user is re-read
 * from the DB so deleted users or changed roles take effect immediately.
 */
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedError('Authentication required');

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }

    const user = await users.findById(payload.sub);
    if (!user) throw new UnauthorizedError('User no longer exists');

    req.user = user.toJSON();
    next();
  } catch (err) {
    next(err);
  }
}

/** Must run after authenticate. Allows only admins. */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return next(new ForbiddenError('Admin access required'));
  return next();
}

module.exports = { authenticate, requireAdmin };
