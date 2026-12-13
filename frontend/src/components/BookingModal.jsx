import { useState } from 'react';
import Modal from './Modal';
import { ErrorBanner, primaryButton, secondaryButton } from './ui';
import { ticketCountError } from '../utils/eventRules';
import { formatDateTime, formatPrice } from '../utils/format';
import { errorMessage } from '../api/client';

/** Lets the user choose a ticket count, shows the total and submits the booking. */
export default function BookingModal({ event, onConfirm, onClose }) {
  const maxSelectable = Math.max(1, event.seatsAvailable);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const validation = ticketCountError(tickets, event.seatsAvailable);

  const change = (delta) => setTickets((t) => Math.min(maxSelectable, Math.max(1, t + delta)));

  const submit = async (e) => {
    e.preventDefault();
    if (validation) return;
    setSubmitting(true);
    setError('');
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <div>
          <h3 className="font-semibold text-white">{event.name}</h3>
          <p className="text-sm text-white/55">
            {formatDateTime(event.dateTime)} · {event.venue}
          </p>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-white/[0.03] p-4">
          <div>
            <div className="text-sm font-medium text-white/80">Tickets</div>
            <div className="text-xs text-white/55">{event.seatsAvailable} available · {formatPrice(event.ticketPrice)} each</div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Fewer tickets" onClick={() => change(-1)} disabled={tickets <= 1} className="h-9 w-9 rounded-full border border-white/10 bg-white/[0.04] text-lg font-bold text-white/80 disabled:opacity-40">
              −
            </button>
            <input
              aria-label="Number of tickets"
              type="number"
              min={1}
              max={maxSelectable}
              value={tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
              className="w-14 rounded-lg border border-white/10 py-1.5 text-center font-semibold"
            />
            <button type="button" aria-label="More tickets" onClick={() => change(1)} disabled={tickets >= maxSelectable} className="h-9 w-9 rounded-full border border-white/10 bg-white/[0.04] text-lg font-bold text-white/80 disabled:opacity-40">
              +
            </button>
          </div>
        </div>

        {validation && <p className="text-sm text-rose-300">{validation}</p>}
        <ErrorBanner>{error}</ErrorBanner>

        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <div className="text-xs text-white/55">Total</div>
            <div className="text-2xl font-extrabold text-white" data-testid="booking-total">
              {formatPrice(validation ? 0 : tickets * event.ticketPrice)}
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" disabled={Boolean(validation) || submitting} className={primaryButton}>
              {submitting ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
