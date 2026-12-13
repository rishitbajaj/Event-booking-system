const eventService = require('../services/eventService');

/** HTTP adapters for the event service. */

async function create(req, res) {
  res.status(201).json(await eventService.createEvent(req.body));
}

async function listUpcoming(req, res) {
  res.json(await eventService.listUpcomingEvents());
}

async function search(req, res) {
  res.json(await eventService.searchEvents(req.query));
}

async function update(req, res) {
  res.json(await eventService.updateEvent(req.params.id, req.body));
}

async function remove(req, res) {
  await eventService.deleteEvent(req.params.id);
  res.status(204).end();
}

async function addSeats(req, res) {
  res.json(await eventService.addSeats(req.params.id, req.body));
}

module.exports = { create, listUpcoming, search, update, remove, addSeats };
