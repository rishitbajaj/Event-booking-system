import client from './client';

/** Thin wrappers around each backend endpoint; every function returns response data. */
const data = (promise) => promise.then((res) => res.data);

export const authApi = {
  register: (body) => data(client.post('/auth/register', body)),
  login: (body) => data(client.post('/auth/login', body)),
};

export const eventsApi = {
  listUpcoming: () => data(client.get('/events')),
  search: (params) => data(client.get('/events/search', { params })),
  create: (body) => data(client.post('/events', body)),
  update: (id, body) => data(client.put(`/events/${id}`, body)),
  remove: (id) => data(client.delete(`/events/${id}`)),
  addSeats: (id, seats) => data(client.post(`/events/${id}/add-seats`, { seats })),
  book: (id, tickets) => data(client.post(`/events/${id}/book`, { tickets })),
};

export const bookingsApi = {
  mine: () => data(client.get('/bookings/me')),
  cancel: (id) => data(client.post(`/bookings/${id}/cancel`)),
};
