import { bookingAvailability } from '../utils/eventRules';
import { categoryStyle, dateParts, formatPrice } from '../utils/format';

/** Poster-style ticket card for one event. The Book button is disabled when sold out or started. */
export default function EventCard({ event, onBook }) {
  const style = categoryStyle(event.category);
  const date = dateParts(event.dateTime);
  const { bookable, reason } = bookingAvailability(event);
  const lowStock = bookable && event.seatsAvailable <= 10;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white/[0.04] ring-1 ring-white/10 backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-fuchsia-500/20 hover:ring-white/25">
      {/* Poster */}
      <div className={`relative h-44 overflow-hidden bg-gradient-to-br ${style.gradient}`}>
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
        <span
          aria-hidden
          className="absolute -right-3 -bottom-6 text-[7rem] leading-none opacity-90 drop-shadow-2xl transition duration-500 group-hover:scale-110 group-hover:-rotate-6"
        >
          {style.emoji}
        </span>
        <span className="absolute top-4 left-4 rounded-full bg-black/25 px-3 py-1 text-xs font-semibold text-white capitalize backdrop-blur">
          {event.category}
        </span>
        <div className="absolute bottom-4 left-4 text-white">
          <div className="font-display text-5xl leading-none font-extrabold drop-shadow">{date.day}</div>
          <div className="mt-1 text-xs font-bold tracking-[0.2em]">
            {date.month} · {date.weekday}
          </div>
        </div>
        {!bookable && (
          <div
            aria-hidden
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-lg border-4 border-white/90 px-4 py-1 font-display text-2xl font-extrabold tracking-widest text-white uppercase shadow-xl"
          >
            {reason}
          </div>
        )}
      </div>

      {/* Ticket perforation */}
      <div className="relative h-5" aria-hidden>
        <span className="absolute top-0 -left-2.5 h-5 w-5 rounded-full bg-ink-950" />
        <span className="absolute top-0 -right-2.5 h-5 w-5 rounded-full bg-ink-950" />
        <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-white/10" />
      </div>

      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl leading-tight font-bold text-white">{event.name}</h3>
          <span className="mt-1 shrink-0 font-mono text-[10px] text-white/35">{event.eventCode}</span>
        </div>
        <div className="space-y-1 text-sm text-white/60">
          <p>📍 {event.venue}</p>
          <p>🕖 {date.time}</p>
        </div>

        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            <div className="font-display text-2xl font-extrabold text-white">{formatPrice(event.ticketPrice)}</div>
            <div
              className={`mt-0.5 flex items-center gap-1.5 text-xs font-medium ${
                event.seatsAvailable === 0 ? 'text-rose-300' : lowStock ? 'text-amber-300' : 'text-white/50'
              }`}
            >
              {lowStock && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />}
              {event.seatsAvailable === 0 ? 'No seats left' : `${event.seatsAvailable} seats left${lowStock ? ' — hurry!' : ''}`}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onBook(event)}
            disabled={!bookable}
            className="rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/30 transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:from-white/10 disabled:via-white/10 disabled:to-white/10 disabled:text-white/40 disabled:shadow-none"
          >
            {bookable ? 'Book' : reason}
          </button>
        </div>
      </div>
    </article>
  );
}
