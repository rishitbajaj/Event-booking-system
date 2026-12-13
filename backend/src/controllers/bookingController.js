const bookingService = require('../services/bookingService');

/** HTTP adapters for the booking service. */

async function book(req, res) {
  res.status(201).json(await bookingService.bookTickets(req.user.id, req.params.id, req.body));
}

async function listMine(req, res) {
  res.json(await bookingService.listUserBookings(req.user.id));
}

async function cancel(req, res) {
  res.json(await bookingService.cancelBooking(req.user.id, req.params.id));
}

module.exports = { book, listMine, cancel };
