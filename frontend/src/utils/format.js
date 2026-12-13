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
  concert: { emoji: '🎸', gradient: 'from-fuchsia-500 to-pink-500', chip: 'bg-fuchsia-100 text-fuchsia-700' },
  conference: { emoji: '🎤', gradient: 'from-sky-500 to-indigo-500', chip: 'bg-sky-100 text-sky-700' },
  sports: { emoji: '🏏', gradient: 'from-emerald-500 to-teal-500', chip: 'bg-emerald-100 text-emerald-700' },
  theatre: { emoji: '🎭', gradient: 'from-amber-500 to-orange-500', chip: 'bg-amber-100 text-amber-700' },
};

export const categoryStyle = (category) =>
  CATEGORY_STYLES[category] || { emoji: '🎟️', gradient: 'from-slate-500 to-slate-700', chip: 'bg-slate-100 text-slate-700' };
