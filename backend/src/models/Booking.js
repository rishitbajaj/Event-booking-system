const mongoose = require('mongoose');

const STATUSES = ['confirmed', 'cancelled'];

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  tickets: {
    type: Number,
    required: true,
    min: 1,
    validate: { validator: Number.isInteger, message: 'Tickets must be a whole number' },
  },
  // Snapshot: ticket price at the moment of booking x tickets. Later price changes do not affect it.
  totalPrice: { type: Number, required: true, min: 0 },
  bookedAt: { type: Date, default: Date.now },
  status: { type: String, enum: STATUSES, default: 'confirmed' },
  cancelledAt: { type: Date, default: null },
});

bookingSchema.set('toJSON', {
  versionKey: false,
  transform(doc, ret) {
    const { _id, ...rest } = ret;
    return { id: _id.toString(), ...rest };
  },
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
module.exports.STATUSES = STATUSES;
