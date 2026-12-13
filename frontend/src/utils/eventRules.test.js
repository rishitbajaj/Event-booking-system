import { describe, expect, it } from 'vitest';
import { bookingAvailability, canCancel, ticketCountError } from './eventRules';
import { inDays, makeBooking, makeEvent } from '../test/fixtures';

describe('bookingAvailability', () => {
  it('allows booking a future event with seats', () => {
    expect(bookingAvailability(makeEvent())).toEqual({ bookable: true, reason: null });
  });

  it('blocks sold-out events', () => {
    expect(bookingAvailability(makeEvent({ seatsAvailable: 0 }))).toEqual({ bookable: false, reason: 'Sold out' });
  });

  it('blocks events that have started (even with seats left)', () => {
    expect(bookingAvailability(makeEvent({ dateTime: inDays(-1) }))).toEqual({ bookable: false, reason: 'Event started' });
  });
});

describe('canCancel', () => {
  it('is true for a confirmed booking of a future event', () => {
    expect(canCancel(makeBooking())).toBe(true);
  });

  it('is false once cancelled', () => {
    expect(canCancel(makeBooking({ status: 'cancelled' }))).toBe(false);
  });

  it('is false after the event starts', () => {
    expect(canCancel(makeBooking({ event: makeEvent({ dateTime: inDays(-1) }) }))).toBe(false);
  });

  it('is false when the event was deleted', () => {
    expect(canCancel(makeBooking({ event: null }))).toBe(false);
  });
});

describe('ticketCountError', () => {
  it.each([0, -1, 1.5, NaN])('rejects %p', (n) => {
    expect(ticketCountError(n, 10)).toMatch(/at least 1/);
  });

  it('rejects more than the seats available', () => {
    expect(ticketCountError(3, 2)).toBe('Only 2 seats left');
    expect(ticketCountError(2, 1)).toBe('Only 1 seat left');
  });

  it('accepts a valid count', () => {
    expect(ticketCountError(2, 2)).toBeNull();
  });
});
