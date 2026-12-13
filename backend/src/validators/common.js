const mongoose = require('mongoose');
const { ValidationError } = require('../errors/AppError');

/** Small, reusable validation primitives shared by the feature validators. */

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const isPositiveInteger = (value) => Number.isInteger(value) && value >= 1;

/** Parses a date from a Date/ISO string/timestamp; returns null when invalid. */
function parseDate(value) {
  if (value === undefined || value === null || value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Throws a 400 for ids that are not valid ObjectIds (instead of a confusing 404/500). */
function assertObjectId(id, label = 'id') {
  if (!mongoose.isValidObjectId(id)) throw new ValidationError(`Invalid ${label}`);
}

/** Escapes user text so it can be embedded in a RegExp literally. */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  isNonEmptyString,
  isFiniteNumber,
  isPositiveInteger,
  parseDate,
  assertObjectId,
  escapeRegex,
};
