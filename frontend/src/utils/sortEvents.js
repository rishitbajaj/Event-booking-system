/** Client-side ordering for the events dashboard. */

export const SORT_OPTIONS = [
  { value: 'date', label: 'Soonest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

const byDate = (a, b) => new Date(a.dateTime) - new Date(b.dateTime);

const COMPARATORS = {
  date: byDate,
  'price-asc': (a, b) => a.ticketPrice - b.ticketPrice || byDate(a, b),
  'price-desc': (a, b) => b.ticketPrice - a.ticketPrice || byDate(a, b),
};

/** Returns a new array ordered by `mode` (unknown modes fall back to date). */
export function sortEvents(events, mode = 'date') {
  return [...events].sort(COMPARATORS[mode] || byDate);
}
