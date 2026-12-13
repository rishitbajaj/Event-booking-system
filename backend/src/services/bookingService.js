const Booking = require('../models/Booking');
const Event = require('../models/Event');
const { ValidationError, NotFoundError, ForbiddenError, ConflictError } = require('../errors/AppError');
const { assertObjectId, isPositiveInteger } = require('../validators/common');

const seatsLabel = (n) => `${n} seat${n === 1 ? '' : 's'}`;

/**
 * Called when an atomic seat reservation matched nothing: works out which
 * rule was broken so the client gets a precise error message.
 */
async function explainFailedReservation(eventId, tickets, now) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (event.dateTime <= now) throw new ValidationError('This event has already started and can no longer be booked');
  if (event.seatsAvailable === 0) throw new ValidationError('This event is sold out');
  throw new ValidationError(
    `Cannot book ${tickets} tickets: only ${seatsLabel(event.seatsAvailable)} available`,
  );
}

/**
 * Books tickets for an event.
 *
 * Seats are reserved with a single conditional update (event not started AND
 * enough seats), so concurrent requests can never oversell, and seats are
 * untouched whenever the request is rejected.
 */
async function bookTickets(userId, eventId, body = {}) {
  assertObjectId(eventId, 'event id');
  const { tickets } = body;
  if (!isPositiveInteger(tickets)) {
    throw new ValidationError('Tickets must be a whole number of at least 1');
  }

  const now = new Date();
  const event = await Event.findOneAndUpdate(
    { _id: eventId, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after' },
  );
  if (!event) await explainFailedReservation(eventId, tickets, now);

  try {
    const booking = await Booking.create({
      user: userId,
      event: event._id,
      tickets,
      totalPrice: event.ticketPrice * tickets,
      bookedAt: now,
    });
    return booking.populate('event');
  } catch (err) {
    // Compensate: give the reserved seats back if the booking could not be stored.
    await Event.updateOne({ _id: event._id }, { $inc: { seatsAvailable: tickets } });
    throw err;
  }
}

/** The user's bookings, newest first, with event details. */
function listUserBookings(userId) {
  return Booking.find({ user: userId }).sort({ bookedAt: -1, _id: -1 }).populate('event');
}

/**
 * Cancels a booking: only its owner, only before the event starts, only once.
 * The confirmed -> cancelled transition is atomic, so seats are returned
 * exactly once even if two cancel requests race.
 */
async function cancelBooking(userId, bookingId) {
  assertObjectId(bookingId, 'booking id');
  const booking = await Booking.findById(bookingId).populate('event');
  if (!booking) throw new NotFoundError('Booking not found');
  if (booking.user.toString() !== userId) throw new ForbiddenError('You can only cancel your own bookings');
  if (booking.status === 'cancelled') throw new ConflictError('This booking is already cancelled');

  const now = new Date();
  if (!booking.event || booking.event.dateTime <= now) {
    throw new ValidationError('This event has already started, so the booking can no longer be cancelled');
  }

  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: now },
    { returnDocument: 'after' },
  ).populate('event');
  if (!cancelled) throw new ConflictError('This booking is already cancelled');

  await Event.updateOne({ _id: booking.event._id }, { $inc: { seatsAvailable: booking.tickets } });
  cancelled.event.seatsAvailable += booking.tickets;
  return cancelled;
}

/** Marks every confirmed booking of an event as cancelled (used when an admin deletes the event). */
function cancelAllForEvent(eventId) {
  return Booking.updateMany(
    { event: eventId, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date() },
  );
}

module.exports = { bookTickets, listUserBookings, cancelBooking, cancelAllForEvent };
