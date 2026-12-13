const mongoose = require('mongoose');

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const eventSchema = new mongoose.Schema(
  {
    // Stored upper-case so uniqueness is effectively case-insensitive.
    eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    dateTime: { type: Date, required: true, index: true },
    ticketPrice: { type: Number, required: true, min: 0 },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Seats available must be a whole number' },
    },
  },
  { timestamps: true },
);

eventSchema.set('toJSON', {
  versionKey: false,
  transform(doc, ret) {
    const { _id, createdAt, updatedAt, ...rest } = ret;
    return { id: _id.toString(), ...rest };
  },
});

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
module.exports.CATEGORIES = CATEGORIES;
