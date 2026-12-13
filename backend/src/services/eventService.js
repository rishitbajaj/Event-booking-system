const Event = require('../models/Event');
const { ConflictError, NotFoundError } = require('../errors/AppError');
const { cancelAllForEvent } = require('./bookingService');
const { assertObjectId, escapeRegex } = require('../validators/common');
const {
  validateNewEvent,
  validateEventUpdate,
  validateSeatsToAdd,
  validateSearchQuery,
} = require('../validators/eventValidators');

const BY_DATE = { dateTime: 1 };

const duplicateCode = (code) => new ConflictError(`Event code ${code} already exists`);

/** Runs a write and converts a unique-index violation on eventCode into a 409. */
async function guardDuplicateCode(code, write) {
  try {
    return await write();
  } catch (err) {
    if (err.code === 11000) throw duplicateCode(code);
    throw err;
  }
}

async function findEventOrThrow(id) {
  assertObjectId(id, 'event id');
  const event = await Event.findById(id);
  if (!event) throw new NotFoundError('Event not found');
  return event;
}

async function createEvent(input) {
  const data = validateNewEvent(input);
  if (await Event.exists({ eventCode: data.eventCode })) throw duplicateCode(data.eventCode);
  return guardDuplicateCode(data.eventCode, () => Event.create(data));
}

/** All events that have not started yet, soonest first. */
function listUpcomingEvents() {
  return Event.find({ dateTime: { $gt: new Date() } }).sort(BY_DATE);
}

/**
 * Search by any combination of name, venue (partial, case-insensitive),
 * category, date range and price range. Without an explicit `from`, only
 * upcoming events are returned.
 */
function searchEvents(query) {
  const { name, venue, category, from, to, minPrice, maxPrice } = validateSearchQuery(query);
  const filter = { dateTime: { $gte: from || new Date() } };

  if (to) filter.dateTime.$lte = to;
  if (name) filter.name = { $regex: escapeRegex(name), $options: 'i' };
  if (venue) filter.venue = { $regex: escapeRegex(venue), $options: 'i' };
  if (category) filter.category = category;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = {};
    if (minPrice !== undefined) filter.ticketPrice.$gte = minPrice;
    if (maxPrice !== undefined) filter.ticketPrice.$lte = maxPrice;
  }

  return Event.find(filter).sort(BY_DATE);
}

async function updateEvent(id, input) {
  const event = await findEventOrThrow(id);
  const changes = validateEventUpdate(input);

  if (changes.eventCode && changes.eventCode !== event.eventCode) {
    const taken = await Event.exists({ eventCode: changes.eventCode, _id: { $ne: event._id } });
    if (taken) throw duplicateCode(changes.eventCode);
  }

  event.set(changes);
  return guardDuplicateCode(changes.eventCode, () => event.save());
}

async function deleteEvent(id) {
  assertObjectId(id, 'event id');
  const event = await Event.findByIdAndDelete(id);
  if (!event) throw new NotFoundError('Event not found');
  await cancelAllForEvent(event._id);
  return event;
}

/** Atomically increases seats available. */
async function addSeats(id, body) {
  assertObjectId(id, 'event id');
  const seats = validateSeatsToAdd(body);
  const event = await Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, { returnDocument: 'after' });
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
  findEventOrThrow,
};
