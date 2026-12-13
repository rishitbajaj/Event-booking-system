const { ValidationError } = require('../errors/AppError');
const { CATEGORIES } = require('../models/Event');
const { isNonEmptyString, isFiniteNumber, isPositiveInteger, parseDate } = require('./common');

/**
 * Field rules for an event. Each rule validates one raw value and returns the
 * normalised value, or throws a ValidationError with a user-facing message.
 */
const FIELD_RULES = {
  eventCode(value) {
    if (!isNonEmptyString(value)) throw new ValidationError('Event code is required');
    return value.trim().toUpperCase();
  },
  name(value) {
    if (!isNonEmptyString(value)) throw new ValidationError('Name is required');
    return value.trim();
  },
  venue(value) {
    if (!isNonEmptyString(value)) throw new ValidationError('Venue is required');
    return value.trim();
  },
  category(value) {
    if (!CATEGORIES.includes(value)) {
      throw new ValidationError(`Category must be one of: ${CATEGORIES.join(', ')}`);
    }
    return value;
  },
  dateTime(value) {
    const date = parseDate(value);
    if (!date) throw new ValidationError('Date and time must be a valid date');
    if (date <= new Date()) throw new ValidationError('Date and time must be in the future');
    return date;
  },
  ticketPrice(value) {
    if (!isFiniteNumber(value) || value < 0) {
      throw new ValidationError('Ticket price must be a number of 0 or more');
    }
    return value;
  },
  seatsAvailable(value) {
    if (!Number.isInteger(value) || value < 0) {
      throw new ValidationError('Seats available must be a whole number of 0 or more');
    }
    return value;
  },
};

const FIELDS = Object.keys(FIELD_RULES);

/** Validates a full event for creation: every field is required. */
function validateNewEvent(body = {}) {
  return Object.fromEntries(FIELDS.map((field) => [field, FIELD_RULES[field](body[field])]));
}

/** Validates a partial update: only the fields present are checked; unknown keys are ignored. */
function validateEventUpdate(body = {}) {
  const present = FIELDS.filter((field) => body[field] !== undefined);
  if (present.length === 0) throw new ValidationError('No updatable fields were provided');
  return Object.fromEntries(present.map((field) => [field, FIELD_RULES[field](body[field])]));
}

/** Validates the body of an add-seats request. */
function validateSeatsToAdd(body = {}) {
  if (!isPositiveInteger(body.seats)) {
    throw new ValidationError('Seats must be a whole number of at least 1');
  }
  return body.seats;
}

/** Parses an optional numeric query parameter. */
function optionalNumber(value, label) {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new ValidationError(`${label} must be a number of 0 or more`);
  return number;
}

/** Parses an optional date query parameter. */
function optionalDate(value, label) {
  if (value === undefined || value === '') return undefined;
  const date = parseDate(value);
  if (!date) throw new ValidationError(`${label} must be a valid date`);
  return date;
}

/** Validates and normalises the search query string. */
function validateSearchQuery(query = {}) {
  const criteria = {
    name: isNonEmptyString(query.name) ? query.name.trim() : undefined,
    venue: isNonEmptyString(query.venue) ? query.venue.trim() : undefined,
    category: isNonEmptyString(query.category) ? query.category : undefined,
    from: optionalDate(query.from, 'from'),
    to: optionalDate(query.to, 'to'),
    minPrice: optionalNumber(query.minPrice, 'minPrice'),
    maxPrice: optionalNumber(query.maxPrice, 'maxPrice'),
  };

  if (criteria.category !== undefined) FIELD_RULES.category(criteria.category);
  if (criteria.minPrice !== undefined && criteria.maxPrice !== undefined && criteria.minPrice > criteria.maxPrice) {
    throw new ValidationError('minPrice cannot be greater than maxPrice');
  }
  if (criteria.from && criteria.to && criteria.from > criteria.to) {
    throw new ValidationError('from cannot be later than to');
  }
  return criteria;
}

module.exports = { validateNewEvent, validateEventUpdate, validateSeatsToAdd, validateSearchQuery };
