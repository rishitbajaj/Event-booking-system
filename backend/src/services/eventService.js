const events = require('../repositories/eventRepository');
const { cancelAllForEvent } = require('./bookingService');
const { ConflictError, NotFoundError } = require('../errors/AppError');
const { assertObjectId } = require('../validators/common');
const {
  validateNewEvent,
  validateEventUpdate,
  validateSeatsToAdd,
  validateSearchQuery,
} = require('../validators/eventValidators');

const DUPLICATE_KEY = 11000;

const duplicateCode = (code) => new ConflictError(`Event code ${code} already exists`);

/** Runs a write and converts a unique-index violation on eventCode into a 409. */
async function guardDuplicateCode(code, write) {
  try {
    return await write();
  } catch (err) {
    if (err.code === DUPLICATE_KEY) throw duplicateCode(code);
    throw err;
  }
}

async function findEventOrThrow(id) {
  assertObjectId(id, 'event id');
  const event = await events.findById(id);
  if (!event) throw new NotFoundError('Event not found');
  return event;
}

async function createEvent(input) {
  const data = validateNewEvent(input);
  if (await events.codeExists(data.eventCode)) throw duplicateCode(data.eventCode);
  return guardDuplicateCode(data.eventCode, () => events.create(data));
}

/** All events that have not started yet, soonest first. */
function listUpcomingEvents() {
  return events.findUpcoming(new Date());
}

/**
 * Search by any combination of name, venue (partial, case-insensitive),
 * category, date range and price range. Without an explicit `from`, only
 * upcoming events are returned.
 */
function searchEvents(query) {
  return events.search(validateSearchQuery(query), new Date());
}

async function updateEvent(id, input) {
  const event = await findEventOrThrow(id);
  const changes = validateEventUpdate(input);

  const codeChanged = changes.eventCode && changes.eventCode !== event.eventCode;
  if (codeChanged && (await events.codeExists(changes.eventCode, event._id))) {
    throw duplicateCode(changes.eventCode);
  }

  return guardDuplicateCode(changes.eventCode, () => events.update(event, changes));
}

/** Deletes an event and cancels its confirmed bookings so users can see what happened. */
async function deleteEvent(id) {
  assertObjectId(id, 'event id');
  const event = await events.deleteById(id);
  if (!event) throw new NotFoundError('Event not found');
  await cancelAllForEvent(event._id);
  return event;
}

/** Atomically increases seats available. */
async function addSeats(id, body) {
  assertObjectId(id, 'event id');
  const seats = validateSeatsToAdd(body);
  const event = await events.addSeats(id, seats);
  if (!event) throw new NotFoundError('Event not found');
  return event;
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
