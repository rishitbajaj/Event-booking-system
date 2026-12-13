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
  confirmed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-slate-200 text-slate-600',
  past: 'bg-indigo-100 text-indigo-700',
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
    <li className={`flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center ${status === 'cancelled' ? 'opacity-70' : ''}`}>
      <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${style.gradient} text-2xl`}>{style.emoji}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate font-bold text-slate-900">{event ? event.name : 'Event removed by organiser'}</h3>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[status]}`}>
            {status === 'past' ? 'attended' : status}
          </span>
        </div>
        {event && (
          <p className="mt-0.5 text-sm text-slate-500">
            {formatDateTime(event.dateTime)} · {event.venue}
          </p>
        )}
        <p className="mt-1 text-xs text-slate-400">
          Booked {formatDateTime(booking.bookedAt)} · Ref {booking.id.slice(-8).toUpperCase()}
        </p>
      </div>
      <div className="flex items-center justify-between gap-6 sm:justify-end">
        <div className="text-right">
          <div className="text-sm text-slate-500">
            {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
          </div>
          <div className="text-lg font-extrabold text-slate-900">{formatPrice(booking.totalPrice)}</div>
        </div>
        {canCancel(booking) && (
          <button type="button" onClick={() => onCancel(booking)} className={`${secondaryButton} border-rose-200 text-rose-600 hover:bg-rose-50`}>
            Cancel
          </button>
        )}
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
          <h1 className="text-3xl font-extrabold text-slate-900">My bookings</h1>
          <p className="text-slate-500">All your tickets in one place.</p>
        </div>
        {bookings.length > 0 && (
          <div className="flex gap-3">
            <div className="rounded-xl bg-white px-4 py-2 shadow-sm ring-1 ring-slate-200">
              <div className="text-xs text-slate-500">Upcoming</div>
              <div className="text-xl font-extrabold text-slate-900">{active.length}</div>
            </div>
            <div className="rounded-xl bg-white px-4 py-2 shadow-sm ring-1 ring-slate-200">
              <div className="text-xs text-slate-500">Upcoming spend</div>
              <div className="text-xl font-extrabold text-slate-900">{formatPrice(spent)}</div>
            </div>
          </div>
        )}
      </div>

      {error && <ErrorBanner>{errorMessage(error)}</ErrorBanner>}

      {isLoading ? (
        <Spinner label="Loading your bookings…" />
      ) : bookings.length === 0 ? (
        <EmptyState icon="🎫" title="No bookings yet">
          <Link to="/" className="font-semibold text-indigo-600 hover:underline">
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
          <p className="text-slate-600">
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
