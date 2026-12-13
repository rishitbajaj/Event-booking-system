const DAY = 24 * 60 * 60 * 1000;
export const inDays = (n) => new Date(Date.now() + n * DAY).toISOString();

export const makeEvent = (overrides = {}) => ({
  id: 'evt1',
  eventCode: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Arena, Pune',
  category: 'concert',
  dateTime: inDays(10),
  ticketPrice: 1500,
  seatsAvailable: 20,
  ...overrides,
});

export const makeBooking = (overrides = {}) => ({
  id: 'bkg00000001',
  tickets: 2,
  totalPrice: 3000,
  status: 'confirmed',
  bookedAt: inDays(-1),
  event: makeEvent(),
  ...overrides,
});
