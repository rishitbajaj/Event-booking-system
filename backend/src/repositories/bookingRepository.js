const Booking = require('../models/Booking');

/** Data access for bookings. Reads populate the related event for display. */

const create = (data) => Booking.create(data).then((booking) => booking.populate('event'));

const findByIdWithEvent = (id) => Booking.findById(id).populate('event');

/** A user's bookings, newest first. */
const findByUser = (userId) => Booking.find({ user: userId }).sort({ bookedAt: -1, _id: -1 }).populate('event');

/**
 * Atomically moves a booking from confirmed to cancelled. Returns the updated
 * booking, or null if it was not confirmed (e.g. a concurrent cancel won).
 */
const markCancelled = (id, at) =>
  Booking.findOneAndUpdate(
    { _id: id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: at },
    { returnDocument: 'after' },
  ).populate('event');

/** Cancels every confirmed booking of an event. */
const cancelAllForEvent = (eventId, at) =>
  Booking.updateMany({ event: eventId, status: 'confirmed' }, { status: 'cancelled', cancelledAt: at });

module.exports = { create, findByIdWithEvent, findByUser, markCancelled, cancelAllForEvent };
