const request = require('supertest');
const { createApp } = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const { createUserWithToken, createEvent, inDays } = require('./helpers');

const app = createApp();

let admin;
let alice;
let bob;

beforeEach(async () => {
  admin = await createUserWithToken({ role: 'admin' });
  alice = await createUserWithToken({ name: 'Alice' });
  bob = await createUserWithToken({ name: 'Bob' });
});

const book = (who, eventId, body) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', who.auth).send(body);
const seatsOf = async (eventId) => (await Event.findById(eventId)).seatsAvailable;

describe('Booking routes are protected', () => {
  it.each([
    ['post', '/api/events/507f1f77bcf86cd799439011/book'],
    ['get', '/api/bookings/me'],
    ['post', '/api/bookings/507f1f77bcf86cd799439011/cancel'],
  ])('%s %s requires a token', async (method, url) => {
    expect((await request(app)[method](url)).status).toBe(401);
  });
});

describe('POST /api/events/:id/book', () => {
  it('creates a confirmed booking and decreases seats by the ticket count', async () => {
    const event = await createEvent({ ticketPrice: 1200, seatsAvailable: 10 });
    const before = Date.now();

    const res = await book(alice, event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      tickets: 2,
      totalPrice: 2400,
      status: 'confirmed',
      user: alice.user.id,
    });
    expect(res.body.event.id).toBe(event.id);
    expect(new Date(res.body.bookedAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('allows booking exactly the remaining seats', async () => {
    const event = await createEvent({ seatsAvailable: 3 });
    const res = await book(alice, event.id, { tickets: 3 });
    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it.each([[0], [-1], [1.5], ['2'], [null], [undefined]])(
    'rejects tickets=%p and leaves seats unchanged',
    async (tickets) => {
      const event = await createEvent({ seatsAvailable: 10 });
      const res = await book(alice, event.id, { tickets });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/whole number of at least 1/i);
      expect(await seatsOf(event.id)).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    },
  );

  it('rejects more tickets than seats available', async () => {
    const event = await createEvent({ seatsAvailable: 2 });
    const res = await book(alice, event.id, { tickets: 3 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/only 2 seats? available/i);
    expect(await seatsOf(event.id)).toBe(2);
  });

  it('rejects booking a sold-out event', async () => {
    const event = await createEvent({ seatsAvailable: 0 });
    const res = await book(alice, event.id, { tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/sold out/i);
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent({ dateTime: inDays(-1), seatsAvailable: 10 });
    const res = await book(alice, event.id, { tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already started/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book(alice, '507f1f77bcf86cd799439011', { tickets: 1 });
    expect(res.status).toBe(404);
  });

  it('keeps the price paid even if the ticket price changes later', async () => {
    const event = await createEvent({ ticketPrice: 1000 });
    const res = await book(alice, event.id, { tickets: 2 });
    await Event.findByIdAndUpdate(event.id, { ticketPrice: 5000 });

    const stored = await Booking.findById(res.body.id);
    expect(stored.totalPrice).toBe(2000);
  });

  it('never oversells when requests race for the last seats', async () => {
    const event = await createEvent({ seatsAvailable: 5 });

    const results = await Promise.all([
      book(alice, event.id, { tickets: 3 }),
      book(bob, event.id, { tickets: 3 }),
      book(alice, event.id, { tickets: 3 }),
    ]);

    const succeeded = results.filter((r) => r.status === 201);
    expect(succeeded).toHaveLength(1);
    expect(await seatsOf(event.id)).toBe(2);
    expect(await Booking.countDocuments()).toBe(1);
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only the logged-in user’s bookings, newest first, with event details', async () => {
    const first = await createEvent({ name: 'First' });
    const second = await createEvent({ name: 'Second' });
    await book(alice, first.id, { tickets: 1 });
    await book(bob, first.id, { tickets: 4 });
    await book(alice, second.id, { tickets: 2 });

    const res = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((b) => b.event.name)).toEqual(['Second', 'First']);
    expect(res.body[0].event).toMatchObject({ venue: expect.any(String), dateTime: expect.any(String) });
  });

  it('returns an empty list when the user has no bookings', async () => {
    const res = await request(app).get('/api/bookings/me').set('Authorization', bob.auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  const cancel = (who, bookingId) =>
    request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', who.auth);

  it('cancels the booking and returns its tickets to the event', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = (await book(alice, event.id, { tickets: 4 })).body;
    expect(await seatsOf(event.id)).toBe(6);

    const res = await cancel(alice, booking.id);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('only lets the user who made the booking cancel it', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = (await book(alice, event.id, { tickets: 4 })).body;

    const res = await cancel(bob, booking.id);

    expect(res.status).toBe(403);
    expect((await Booking.findById(booking.id)).status).toBe('confirmed');
    expect(await seatsOf(event.id)).toBe(6);
  });

  it('does not let an admin cancel someone else’s booking', async () => {
    const event = await createEvent();
    const booking = (await book(alice, event.id, { tickets: 1 })).body;
    expect((await cancel(admin, booking.id)).status).toBe(403);
  });

  it('cannot cancel the same booking twice', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = (await book(alice, event.id, { tickets: 4 })).body;
    await cancel(alice, booking.id);

    const res = await cancel(alice, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already cancelled/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    const event = await createEvent({ seatsAvailable: 10, dateTime: inDays(-1) });
    const booking = await Booking.create({
      user: alice.user.id,
      event: event.id,
      tickets: 2,
      totalPrice: 100,
    });

    const res = await cancel(alice, booking.id);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already started/i);
    expect((await Booking.findById(booking.id)).status).toBe('confirmed');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await cancel(alice, '507f1f77bcf86cd799439011')).status).toBe(404);
  });

  it('a concurrent double-cancel only returns the seats once', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = (await book(alice, event.id, { tickets: 4 })).body;

    const results = await Promise.all([cancel(alice, booking.id), cancel(alice, booking.id)]);

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await seatsOf(event.id)).toBe(10);
  });
});

describe('Deleting an event with bookings', () => {
  it('marks its confirmed bookings as cancelled', async () => {
    const event = await createEvent();
    const booking = (await book(alice, event.id, { tickets: 1 })).body;

    await request(app).delete(`/api/events/${event.id}`).set('Authorization', admin.auth);

    expect((await Booking.findById(booking.id)).status).toBe('cancelled');
  });
});
