/** Filter state used by the events dashboard, and its mapping to API query params. */

export const EMPTY_FILTERS = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Converts UI filter state into API query params (drops empties, expands date-only values to day bounds). */
export function toSearchParams(filters) {
  const params = {};
  if (filters.name.trim()) params.name = filters.name.trim();
  if (filters.venue.trim()) params.venue = filters.venue.trim();
  if (filters.category) params.category = filters.category;
  if (filters.from) params.from = new Date(`${filters.from}T00:00:00`).toISOString();
  if (filters.to) params.to = new Date(`${filters.to}T23:59:59.999`).toISOString();
  if (filters.minPrice !== '') params.minPrice = filters.minPrice;
  if (filters.maxPrice !== '') params.maxPrice = filters.maxPrice;
  return params;
}
