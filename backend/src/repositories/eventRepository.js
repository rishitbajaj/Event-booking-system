const Event = require('../models/Event');
const { escapeRegex } = require('../validators/common');

/** Data access for events, including the atomic seat operations. */

const BY_DATE = { dateTime: 1 };
const AFTER_UPDATE = { returnDocument: 'after' };

/** True if another event (optionally excluding `exceptId`) already uses `eventCode`. */
function codeExists(eventCode, exceptId) {
  const filter = { eventCode };
  if (exceptId) filter._id = { $ne: exceptId };
  return Event.exists(filter).then(Boolean);
}

const create = (data) => Event.create(data);

const findById = (id) => Event.findById(id);

const findUpcoming = (now) => Event.find({ dateTime: { $gt: now } }).sort(BY_DATE);

/**
 * Finds events matching normalised search criteria. Events before `from`
 * (default: now) are excluded; text fields match partially and case-insensitively.
 */
function search({ name, venue, category, from, to, minPrice, maxPrice }, now) {
  const filter = { dateTime: { $gte: from || now } };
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

/** Applies validated changes to a loaded event document and saves it. */
function update(event, changes) {
  event.set(changes);
  return event.save();
}

const deleteById = (id) => Event.findByIdAndDelete(id);

const addSeats = (id, seats) => Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, AFTER_UPDATE);

/**
 * Atomically takes `tickets` seats if the event has not started and has enough
 * seats. Returns the updated event, or null when the condition did not match.
 */
const reserveSeats = (id, tickets, now) =>
  Event.findOneAndUpdate(
    { _id: id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    AFTER_UPDATE,
  );

/** Atomically gives seats back (cancellation or a failed booking write). */
const releaseSeats = (id, tickets) => Event.updateOne({ _id: id }, { $inc: { seatsAvailable: tickets } });

module.exports = {
  codeExists,
  create,
  findById,
  findUpcoming,
  search,
  update,
  deleteById,
  addSeats,
  reserveSeats,
  releaseSeats,
};
