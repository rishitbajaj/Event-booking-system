const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('./tokenService');
const { ConflictError, UnauthorizedError } = require('../errors/AppError');
const { validateRegistration, validateLogin } = require('../validators/authValidators');

const SALT_ROUNDS = 10;

const authResult = (user) => ({ token: signToken(user), user: user.toJSON() });

/**
 * Registers a regular user. The role is never taken from client input:
 * admins are created only via the seed script.
 */
async function register(input) {
  const { name, email, password } = validateRegistration(input);

  if (await User.exists({ email })) {
    throw new ConflictError('This email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const user = await User.create({ name, email, passwordHash, role: 'user' });
    return authResult(user);
  } catch (err) {
    // Lost a race with a concurrent registration for the same email.
    if (err.code === 11000) throw new ConflictError('This email is already registered');
    throw err;
  }
}

/** Verifies credentials. Same error for unknown email and wrong password to avoid user enumeration. */
async function login(input) {
  const { email, password } = validateLogin(input);
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new UnauthorizedError('Invalid email or password');
  return authResult(user);
}

module.exports = { register, login };
