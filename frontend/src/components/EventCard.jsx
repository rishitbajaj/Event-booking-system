import { bookingAvailability } from '../utils/eventRules';
import { categoryStyle, dateParts, formatPrice } from '../utils/format';

/** Visual "ticket" card for one event, with a Book button that is disabled when sold out or started. */
export default function EventCard({ event, onBook }) {
  const style = categoryStyle(event.category);
  const date = dateParts(event.dateTime);
  const { bookable, reason } = bookingAvailability(event);
  const lowStock = bookable && event.seatsAvailable <= 10;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl">
      <div className={`relative flex items-start justify-between bg-gradient-to-br ${style.gradient} p-5 text-white`}>
        <div className="rounded-xl bg-white/20 px-3 py-2 text-center backdrop-blur">
          <div className="text-xs font-bold tracking-widest">{date.month}</div>
          <div className="text-2xl leading-none font-extrabold">{date.day}</div>
          <div className="text-xs opacity-90">{date.weekday}</div>
        </div>
        <span className="text-4xl drop-shadow transition group-hover:scale-110" aria-hidden>
          {style.emoji}
        </span>
        {/* Perforation dots for the ticket look */}
        <div className="absolute -bottom-2 left-0 flex w-full justify-around">
          {Array.from({ length: 14 }).map((_, i) => (
            <span key={i} className="h-4 w-4 rounded-full bg-slate-50" />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 pt-6">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${style.chip}`}>{event.category}</span>
          <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
        </div>
        <h3 className="text-lg leading-snug font-bold text-slate-900">{event.name}</h3>
        <div className="space-y-1 text-sm text-slate-600">
          <p>📍 {event.venue}</p>
          <p>🕖 {date.time}</p>
        </div>

        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            <div className="text-xl font-extrabold text-slate-900">{formatPrice(event.ticketPrice)}</div>
            <div className={`text-xs font-medium ${event.seatsAvailable === 0 ? 'text-rose-600' : lowStock ? 'text-amber-600' : 'text-slate-500'}`}>
              {event.seatsAvailable === 0 ? 'No seats left' : `${event.seatsAvailable} seats left${lowStock ? ' — hurry!' : ''}`}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onBook(event)}
            disabled={!bookable}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {bookable ? 'Book' : reason}
          </button>
        </div>
      </div>
    </article>
  );
}
