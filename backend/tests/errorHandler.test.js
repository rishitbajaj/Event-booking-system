const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');
const { errorHandler } = require('../src/middleware/errorHandler');
const { ConflictError } = require('../src/errors/AppError');

/** Invokes the error handler with a fake response and returns { status, body }. */
function handle(err) {
  const res = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  errorHandler(err, {}, res, () => {});
  return { status: res.statusCode, body: res.body };
}

describe('errorHandler', () => {
  it('maps domain errors to their status and message', () => {
    expect(handle(new ConflictError('Taken'))).toEqual({ status: 409, body: { error: 'Taken' } });
  });

  it('maps a Mongoose CastError to 400', () => {
    const err = new mongoose.Error.CastError('ObjectId', 'abc', '_id');
    expect(handle(err).status).toBe(400);
  });

  it('maps a Mongoose ValidationError to 400 with the field messages', () => {
    const err = new mongoose.Error.ValidationError();
    err.addError('tickets', new mongoose.Error.ValidatorError({ message: 'Tickets must be a whole number' }));
    expect(handle(err)).toEqual({ status: 400, body: { error: 'Tickets must be a whole number' } });
  });

  it('hides unexpected errors behind a generic 500', () => {
    expect(handle(new Error('db exploded'))).toEqual({ status: 500, body: { error: 'Internal server error' } });
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(createApp())
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/malformed json/i);
  });
});
