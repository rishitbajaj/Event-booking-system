const request = require('supertest');
const { createApp } = require('../src/app');
const Event = require('../src/models/Event');
const { createUserWithToken, eventPayload, createEvent, inDays } = require('./helpers');

const app = createApp();

let admin;
let user;

beforeEach(async () => {
  admin = await createUserWithToken({ role: 'admin' });
  user = await createUserWithToken({ role: 'user' });
});

describe('Event routes are protected', () => {
  it.each([
    ['get', '/api/events'],
    ['get', '/api/events/search'],
    ['post', '/api/events'],
    ['put', '/api/events/507f1f77bcf86cd799439011'],
    ['delete', '/api/events/507f1f77bcf86cd799439011'],
    ['post', '/api/events/507f1f77bcf86cd799439011/add-seats'],
  ])('%s %s requires a token', async (method, url) => {
    const res = await request(app)[method](url);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const body = eventPayload({ eventCode: 'cp-2027' });
    const res = await request(app).post('/api/events').set('Authorization', admin.auth).send(body);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      eventCode: 'CP-2027',
      name: body.name,
      venue: body.venue,
      category: 'concert',
      ticketPrice: 2500,
      seatsAvailable: 100,
    });
    expect(new Date(res.body.dateTime).toISOString()).toBe(body.dateTime);
  });

  it('forbids regular users', async () => {
    const res = await request(app).post('/api/events').set('Authorization', user.auth).send(eventPayload());
    expect(res.status).toBe(403);
    expect(await Event.countDocuments()).toBe(0);
  });

  it('rejects a duplicate event code (case-insensitive) with 409', async () => {
    await createEvent({ eventCode: 'ROCK-1' });
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload({ eventCode: 'rock-1' }));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code .*already exists/i);
  });

  it.each([
    [{ eventCode: '' }, /event code/i],
    [{ name: '  ' }, /name/i],
    [{ venue: undefined }, /venue/i],
    [{ category: 'karaoke' }, /category/i],
    [{ dateTime: 'not-a-date' }, /date/i],
    [{ dateTime: inDays(-1).toISOString() }, /future/i],
    [{ ticketPrice: -5 }, /price/i],
    [{ ticketPrice: 'free' }, /price/i],
    [{ seatsAvailable: -1 }, /seats/i],
    [{ seatsAvailable: 10.5 }, /seats/i],
  ])('rejects invalid input %#', async (overrides, message) => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload(overrides));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ name: 'Later', dateTime: inDays(20) });
    await createEvent({ name: 'Past', dateTime: inDays(-2) });
    await createEvent({ name: 'Sooner', dateTime: inDays(3) });

    const res = await request(app).get('/api/events').set('Authorization', user.auth);

    expect(res.status).toBe(200);
    expect(res.body.map((e) => e.name)).toEqual(['Sooner', 'Later']);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await createEvent({ name: 'Jazz Night', venue: 'Blue Frog, Pune', category: 'concert', ticketPrice: 800, dateTime: inDays(5) });
    await createEvent({ name: 'React Summit', venue: 'NIMHANS, Bengaluru', category: 'conference', ticketPrice: 3000, dateTime: inDays(15) });
    await createEvent({ name: 'IPL Final', venue: 'Wankhede, Mumbai', category: 'sports', ticketPrice: 5000, dateTime: inDays(40) });
    await createEvent({ name: 'Old Jazz', venue: 'Blue Frog, Pune', category: 'concert', ticketPrice: 500, dateTime: inDays(-5) });
  });

  const search = (query) =>
    request(app).get('/api/events/search').query(query).set('Authorization', user.auth);
  const names = (res) => res.body.map((e) => e.name);

  it('matches name case-insensitively and partially', async () => {
    const res = await search({ name: 'jazz' });
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Jazz Night']);
  });

  it('filters by venue', async () => {
    expect(names(await search({ venue: 'mumbai' }))).toEqual(['IPL Final']);
  });

  it('filters by category', async () => {
    expect(names(await search({ category: 'conference' }))).toEqual(['React Summit']);
  });

  it('filters by date range', async () => {
    const res = await search({ from: inDays(10).toISOString(), to: inDays(20).toISOString() });
    expect(names(res)).toEqual(['React Summit']);
  });

  it('includes past events when the range explicitly starts in the past', async () => {
    const res = await search({ name: 'jazz', from: inDays(-10).toISOString() });
    expect(names(res)).toEqual(['Old Jazz', 'Jazz Night']);
  });

  it('filters by price range', async () => {
    expect(names(await search({ minPrice: 1000, maxPrice: 4000 }))).toEqual(['React Summit']);
  });

  it('combines filters', async () => {
    expect(names(await search({ category: 'concert', maxPrice: 1000 }))).toEqual(['Jazz Night']);
  });

  it('returns all upcoming events with no filters', async () => {
    expect(names(await search({}))).toEqual(['Jazz Night', 'React Summit', 'IPL Final']);
  });

  it('treats regex characters in the name literally', async () => {
    const res = await search({ name: '.*' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it.each([
    [{ minPrice: 'cheap' }],
    [{ from: 'yesterday-ish' }],
    [{ minPrice: 500, maxPrice: 100 }],
  ])('rejects invalid search parameters %#', async (query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update some fields', async () => {
    const event = await createEvent();
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ name: 'Renamed', ticketPrice: 999 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Renamed', ticketPrice: 999, eventCode: event.eventCode });
  });

  it('allows keeping the event’s own code', async () => {
    const event = await createEvent({ eventCode: 'SAME-1' });
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ eventCode: 'same-1', name: 'Still fine' });
    expect(res.status).toBe(200);
  });

  it('rejects changing to a code used by another event', async () => {
    await createEvent({ eventCode: 'TAKEN' });
    const event = await createEvent({ eventCode: 'MINE' });
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ eventCode: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
    expect((await Event.findById(event.id)).eventCode).toBe('MINE');
  });

  it('validates the updated fields', async () => {
    const event = await createEvent();
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ ticketPrice: -1 });
    expect(res.status).toBe(400);
  });

  it('forbids regular users', async () => {
    const event = await createEvent();
    const res = await request(app).put(`/api/events/${event.id}`).set('Authorization', user.auth).send({ name: 'x' });
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event and 400 for a malformed id', async () => {
    const missing = await request(app)
      .put('/api/events/507f1f77bcf86cd799439011')
      .set('Authorization', admin.auth)
      .send({ name: 'x' });
    expect(missing.status).toBe(404);

    const malformed = await request(app).put('/api/events/abc').set('Authorization', admin.auth).send({ name: 'x' });
    expect(malformed.status).toBe(400);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await createEvent();
    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', admin.auth);
    expect(res.status).toBe(204);
    expect(await Event.findById(event.id)).toBeNull();
  });

  it('forbids regular users', async () => {
    const event = await createEvent();
    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', user.auth);
    expect(res.status).toBe(403);
    expect(await Event.findById(event.id)).not.toBeNull();
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).delete('/api/events/507f1f77bcf86cd799439011').set('Authorization', admin.auth);
    expect(res.status).toBe(404);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('increases seats available', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', admin.auth)
      .send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(60);
  });

  it.each([[0], [-3], [2.5], ['ten'], [undefined]])('rejects seats=%p', async (seats) => {
    const event = await createEvent({ seatsAvailable: 10 });
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', admin.auth)
      .send({ seats });
    expect(res.status).toBe(400);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
  });

  it('forbids regular users', async () => {
    const event = await createEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', user.auth)
      .send({ seats: 5 });
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .post('/api/events/507f1f77bcf86cd799439011/add-seats')
      .set('Authorization', admin.auth)
      .send({ seats: 5 });
    expect(res.status).toBe(404);
  });
});
