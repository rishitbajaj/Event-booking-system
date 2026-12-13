import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '../api';
import { errorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { canCancel, hasStarted } from '../utils/eventRules';
import { categoryStyle, formatDateTime, formatPrice } from '../utils/format';
import { EmptyState, ErrorBanner, Spinner, dangerButton, secondaryButton } from '../components/ui';
import Modal from '../components/Modal';

const STATUS_BADGE = {
  confirmed: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30',
  cancelled: 'bg-white/10 text-white/60 ring-1 ring-white/10',
  past: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/30',
};

function statusOf(booking) {
  if (booking.status === 'cancelled') return 'cancelled';
  if (booking.event && hasStarted(booking.event)) return 'past';
  return 'confirmed';
}

function BookingRow({ booking, onCancel }) {
  const { event } = booking;
  const status = statusOf(booking);
  const style = categoryStyle(event?.category);

  return (
    <li
      className={`group flex flex-col overflow-hidden rounded-3xl bg-white/[0.04] ring-1 ring-white/10 backdrop-blur transition hover:ring-white/20 sm:flex-row ${
        status === 'cancelled' ? 'opacity-60 grayscale' : ''
      }`}
    >
      {/* Stub: category art + date */}
      <div className={`relative flex shrink-0 items-center gap-4 overflow-hidden bg-gradient-to-br ${style.gradient} p-5 sm:w-44 sm:flex-col sm:items-start sm:justify-between`}>
        <span aria-hidden className="absolute -right-4 -bottom-6 text-7xl opacity-80">
          {style.emoji}
        </span>
        {event && (
          <div className="relative text-white">
            <div className="font-display text-4xl leading-none font-extrabold">{new Date(event.dateTime).getDate()}</div>
            <div className="mt-1 text-xs font-bold tracking-[0.2em] uppercase">
              {new Date(event.dateTime).toLocaleString('en-IN', { month: 'short' })}
            </div>
          </div>
        )}
      </div>

      {/* Perforation between stub and body */}
      <div aria-hidden className="hidden border-l-2 border-dashed border-white/10 sm:block" />

      <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate font-display text-lg font-bold text-white">{event ? event.name : 'Event removed by organiser'}</h3>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[status]}`}>
            {status === 'past' ? 'attended' : status}
          </span>
        </div>
        {event && (
          <p className="mt-0.5 text-sm text-white/55">
            {formatDateTime(event.dateTime)} · {event.venue}
          </p>
        )}
        <div className="mt-3 flex items-center gap-3">
          <div aria-hidden className="barcode h-6 w-24 rounded-sm opacity-60" />
          <p className="text-xs text-white/40">
            Booked {formatDateTime(booking.bookedAt)} · Ref <span className="font-mono text-white/60">{booking.id.slice(-8).toUpperCase()}</span>
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-6 sm:justify-end">
        <div className="text-right">
          <div className="text-sm text-white/55">
            {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
          </div>
          <div className="font-display text-2xl font-extrabold text-white">{formatPrice(booking.totalPrice)}</div>
        </div>
        {canCancel(booking) && (
          <button type="button" onClick={() => onCancel(booking)} className={`${secondaryButton} text-rose-300 ring-rose-400/30 hover:bg-rose-500/15 hover:text-rose-200`}>
            Cancel
          </button>
        )}
      </div>
      </div>
    </li>
  );
}

/** Lists the user's bookings with a Cancel action where still allowed. */
export default function MyBookingsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [toCancel, setToCancel] = useState(null);

  const { data: bookings = [], isLoading, error } = useQuery({ queryKey: ['bookings'], queryFn: bookingsApi.mine });

  const cancelMutation = useMutation({
    mutationFn: (id) => bookingsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Booking cancelled — your seats have been released.');
    },
    onError: (err) => toast.error(errorMessage(err)),
    onSettled: () => setToCancel(null),
  });

  const active = bookings.filter((b) => statusOf(b) === 'confirmed');
  const spent = active.reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">My bookings</h1>
          <p className="text-white/55">All your tickets in one place.</p>
        </div>
        {bookings.length > 0 && (
          <div className="flex gap-3">
            <div className="rounded-2xl bg-white/[0.04] px-5 py-3 ring-1 ring-white/10 backdrop-blur">
              <div className="text-xs text-white/55">Upcoming</div>
              <div className="text-xl font-extrabold text-white">{active.length}</div>
            </div>
            <div className="rounded-2xl bg-white/[0.04] px-5 py-3 ring-1 ring-white/10 backdrop-blur">
              <div className="text-xs text-white/55">Upcoming spend</div>
              <div className="text-xl font-extrabold text-white">{formatPrice(spent)}</div>
            </div>
          </div>
        )}
      </div>

      {error && <ErrorBanner>{errorMessage(error)}</ErrorBanner>}

      {isLoading ? (
        <Spinner label="Loading your bookings…" />
      ) : bookings.length === 0 ? (
        <EmptyState icon="🎫" title="No bookings yet">
          <Link to="/" className="font-semibold text-fuchsia-300 hover:underline">
            Browse upcoming events →
          </Link>
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {bookings.map((b) => (
            <BookingRow key={b.id} booking={b} onCancel={setToCancel} />
          ))}
        </ul>
      )}

      {toCancel && (
        <Modal title="Cancel booking?" onClose={() => setToCancel(null)}>
          <p className="text-white/70">
            Cancel {toCancel.tickets} ticket{toCancel.tickets > 1 ? 's' : ''} for <span className="font-semibold">{toCancel.event.name}</span>? The seats will be released to other fans.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setToCancel(null)} className={secondaryButton}>
              Keep booking
            </button>
            <button type="button" disabled={cancelMutation.isPending} onClick={() => cancelMutation.mutate(toCancel.id)} className={dangerButton}>
              {cancelMutation.isPending ? 'Cancelling…' : 'Yes, cancel'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
