const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatPrice = (amount) => currency.format(amount);

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

/** Parts for the "ticket stub" date block on event cards. */
export function dateParts(value) {
  const d = new Date(value);
  return {
    month: d.toLocaleString('en-IN', { month: 'short' }).toUpperCase(),
    day: d.getDate(),
    weekday: d.toLocaleString('en-IN', { weekday: 'short' }),
    time: d.toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit' }),
  };
}

/** Converts an ISO date into the value format a <input type="datetime-local"> expects (local time). */
export function toDateTimeLocal(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Visual identity per category: emoji + Tailwind gradient classes. */
export const CATEGORY_STYLES = {
  concert: { emoji: '🎸', gradient: 'from-fuchsia-600 via-pink-500 to-orange-400', chip: 'bg-fuchsia-500/15 text-fuchsia-200' },
  conference: { emoji: '🎤', gradient: 'from-indigo-600 via-sky-500 to-cyan-300', chip: 'bg-sky-500/15 text-sky-200' },
  sports: { emoji: '🏏', gradient: 'from-teal-600 via-emerald-500 to-lime-300', chip: 'bg-emerald-500/15 text-emerald-200' },
  theatre: { emoji: '🎭', gradient: 'from-rose-600 via-orange-500 to-amber-300', chip: 'bg-amber-500/15 text-amber-200' },
};

export const categoryStyle = (category) =>
  CATEGORY_STYLES[category] || { emoji: '🎟️', gradient: 'from-slate-500 to-slate-700', chip: 'bg-slate-100 text-slate-700' };
