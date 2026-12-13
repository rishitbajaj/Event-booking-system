import { CATEGORIES } from '../utils/eventRules';
import { categoryStyle } from '../utils/format';
import { inputClass } from './ui';

export const EMPTY_FILTERS = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Search + filter panel. Controlled: the parent owns the filter state. */
export default function EventFilters({ filters, onChange, onReset }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const toggleCategory = (category) => onChange({ ...filters, category: filters.category === category ? '' : category });
  const active = Object.values(filters).some(Boolean);

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400">🔍</span>
          <input aria-label="Search by name" placeholder="Search events…" value={filters.name} onChange={set('name')} className={`${inputClass} pl-10`} />
        </div>
        <input aria-label="Venue" placeholder="Venue or city" value={filters.venue} onChange={set('venue')} className={`${inputClass} md:w-56`} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIES.map((category) => {
          const selected = filters.category === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={selected}
              onClick={() => toggleCategory(category)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition ${
                selected ? 'bg-indigo-600 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {categoryStyle(category).emoji} {category}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
        <label className="text-xs font-medium text-slate-500">
          From
          <input type="date" value={filters.from} onChange={set('from')} className={`${inputClass} mt-1`} />
        </label>
        <label className="text-xs font-medium text-slate-500">
          To
          <input type="date" value={filters.to} onChange={set('to')} className={`${inputClass} mt-1`} />
        </label>
        <label className="text-xs font-medium text-slate-500">
          Min price (₹)
          <input type="number" min="0" value={filters.minPrice} onChange={set('minPrice')} className={`${inputClass} mt-1`} />
        </label>
        <label className="text-xs font-medium text-slate-500">
          Max price (₹)
          <input type="number" min="0" value={filters.maxPrice} onChange={set('maxPrice')} className={`${inputClass} mt-1`} />
        </label>
        <div className="col-span-2 flex items-end md:col-span-1">
          <button type="button" onClick={onReset} disabled={!active} className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:text-slate-300">
            Clear filters
          </button>
        </div>
      </div>
    </section>
  );
}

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
