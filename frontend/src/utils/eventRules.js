/**
 * Pure UI rules mirroring the backend business rules, so buttons can be
 * disabled up-front. The API remains the source of truth.
 */

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const hasStarted = (event, now = new Date()) => new Date(event.dateTime) <= now;

/** Whether an event can be booked, and if not, a short reason for the button label. */
export function bookingAvailability(event, now = new Date()) {
  if (hasStarted(event, now)) return { bookable: false, reason: 'Event started' };
  if (event.seatsAvailable <= 0) return { bookable: false, reason: 'Sold out' };
  return { bookable: true, reason: null };
}

/** A booking can be cancelled while confirmed and before its event starts. */
export function canCancel(booking, now = new Date()) {
  return Boolean(booking.event) && booking.status === 'confirmed' && !hasStarted(booking.event, now);
}

/** Validates a requested ticket count against the event's remaining seats; returns an error string or null. */
export function ticketCountError(tickets, seatsAvailable) {
  if (!Number.isInteger(tickets) || tickets < 1) return 'Choose at least 1 ticket';
  if (tickets > seatsAvailable) return `Only ${seatsAvailable} seat${seatsAvailable === 1 ? '' : 's'} left`;
  return null;
}
