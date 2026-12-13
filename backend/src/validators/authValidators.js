const { ValidationError } = require('../errors/AppError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

/** Validates and normalises a registration payload; throws ValidationError on bad input. */
function validateRegistration(body = {}) {
  const { name, email, password } = body;
  if (!isNonEmptyString(name)) throw new ValidationError('Name is required');
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    throw new ValidationError('A valid email is required');
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  return { name: name.trim(), email: email.trim().toLowerCase(), password };
}

/** Validates a login payload. */
function validateLogin(body = {}) {
  const { email, password } = body;
  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    throw new ValidationError('Email and password are required');
  }
  return { email: email.trim().toLowerCase(), password };
}

module.exports = { validateRegistration, validateLogin };
