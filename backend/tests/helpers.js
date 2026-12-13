/** Shared fixtures for integration tests. */
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const { signToken } = require('../src/services/tokenService');

let counter = 0;

/** Creates a user directly in the DB and returns { user, token, auth } where auth is the header value. */
async function createUserWithToken({ role = 'user', name } = {}) {
  counter += 1;
  const user = await User.create({
    name: name || `${role} ${counter}`,
    email: `${role}${counter}@example.com`,
    passwordHash: 'not-used-in-these-tests',
    role,
  });
  const token = signToken(user);
  return { user, token, auth: `Bearer ${token}` };
}

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n) => new Date(Date.now() + n * DAY);

/** A valid request body for creating an event. */
function eventPayload(overrides = {}) {
  counter += 1;
  return {
    eventCode: `EVT-${counter}`,
    name: 'Coldplay: Music of the Spheres',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    dateTime: inDays(30).toISOString(),
    ticketPrice: 2500,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Inserts an event straight into the DB (bypasses API validation, e.g. for past events). */
function createEvent(overrides = {}) {
  return Event.create(eventPayload(overrides));
}

module.exports = { createUserWithToken, eventPayload, createEvent, inDays, DAY };
