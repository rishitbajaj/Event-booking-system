/** Unit tests for the pure validation layer (no HTTP, no DB access). */
const {
  validateNewEvent,
  validateEventUpdate,
  validateSeatsToAdd,
  validateSearchQuery,
} = require('../src/validators/eventValidators');
const { validateRegistration, validateLogin } = require('../src/validators/authValidators');
const { escapeRegex, parseDate, isPositiveInteger } = require('../src/validators/common');
const { ValidationError } = require('../src/errors/AppError');

const future = new Date(Date.now() + 86_400_000).toISOString();
const validEvent = {
  eventCode: ' rock-1 ',
  name: ' Rock Night ',
  venue: ' Arena ',
  category: 'concert',
  dateTime: future,
  ticketPrice: 0,
  seatsAvailable: 0,
};

describe('validateNewEvent', () => {
  it('normalises a valid event (trims, upper-cases code, parses date)', () => {
    const result = validateNewEvent(validEvent);
    expect(result).toEqual({
      eventCode: 'ROCK-1',
      name: 'Rock Night',
      venue: 'Arena',
      category: 'concert',
      dateTime: new Date(future),
      ticketPrice: 0,
      seatsAvailable: 0,
    });
  });

  it('ignores unknown fields such as _id or createdAt', () => {
    expect(validateNewEvent({ ...validEvent, _id: 'x', seatsSold: 5 })).not.toHaveProperty('_id');
  });

  it('throws ValidationError for each missing field', () => {
    for (const field of Object.keys(validEvent)) {
      const { [field]: _omitted, ...rest } = validEvent;
      expect(() => validateNewEvent(rest)).toThrow(ValidationError);
    }
  });
});

describe('validateEventUpdate', () => {
  it('validates only the provided fields', () => {
    expect(validateEventUpdate({ ticketPrice: 99 })).toEqual({ ticketPrice: 99 });
  });

  it('rejects an empty update', () => {
    expect(() => validateEventUpdate({ unknown: 1 })).toThrow(/no updatable fields/i);
  });
});

describe('validateSeatsToAdd', () => {
  it.each([1, 50])('accepts %p', (seats) => expect(validateSeatsToAdd({ seats })).toBe(seats));
  it.each([0, -1, 1.5, '5', null])('rejects %p', (seats) => expect(() => validateSeatsToAdd({ seats })).toThrow(ValidationError));
});

describe('validateSearchQuery', () => {
  it('parses numbers and dates from query strings', () => {
    const q = validateSearchQuery({ minPrice: '10', maxPrice: '20', from: '2030-01-01', name: ' jazz ' });
    expect(q).toMatchObject({ minPrice: 10, maxPrice: 20, from: new Date('2030-01-01'), name: 'jazz' });
  });

  it.each([
    [{ category: 'opera' }, /category/i],
    [{ maxPrice: '-1' }, /maxPrice/],
    [{ from: '2030-02-01', to: '2030-01-01' }, /from cannot be later/i],
  ])('rejects %p', (query, message) => {
    expect(() => validateSearchQuery(query)).toThrow(message);
  });
});

describe('auth validators', () => {
  it('normalises registration input', () => {
    expect(validateRegistration({ name: ' Ann ', email: ' ANN@X.COM ', password: 'secret1' })).toEqual({
      name: 'Ann',
      email: 'ann@x.com',
      password: 'secret1',
    });
  });

  it('does not trim passwords (spaces are significant)', () => {
    expect(validateRegistration({ name: 'A', email: 'a@b.co', password: ' pass  ' }).password).toBe(' pass  ');
  });

  it('requires both login fields', () => {
    expect(() => validateLogin({ email: 'a@b.co' })).toThrow(/required/i);
    expect(() => validateLogin()).toThrow(ValidationError);
  });
});

describe('common helpers', () => {
  it('escapeRegex neutralises special characters', () => {
    expect(new RegExp(escapeRegex('a.b*(c)')).test('a.b*(c)')).toBe(true);
    expect(new RegExp(escapeRegex('a.b')).test('axb')).toBe(false);
  });

  it('parseDate returns null for empty or invalid values', () => {
    expect(parseDate('')).toBeNull();
    expect(parseDate(undefined)).toBeNull();
    expect(parseDate('nope')).toBeNull();
    expect(parseDate('2030-01-01')).toEqual(new Date('2030-01-01'));
  });

  it('isPositiveInteger accepts only whole numbers >= 1', () => {
    expect([1, 2, 0, -1, 1.1, '1', NaN].map(isPositiveInteger)).toEqual([true, true, false, false, false, false, false]);
  });
});
