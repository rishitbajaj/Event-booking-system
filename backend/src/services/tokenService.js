const jwt = require('jsonwebtoken');

/** Issues and verifies JWTs. The subject (sub) is the user id; role is looked up fresh per request. */

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return process.env.JWT_SECRET;
}

function signToken(user) {
  return jwt.sign({ sub: user.id }, secret(), { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
}

/** Returns the decoded payload, or throws if the token is invalid/expired. */
function verifyToken(token) {
  return jwt.verify(token, secret());
}

module.exports = { signToken, verifyToken };
