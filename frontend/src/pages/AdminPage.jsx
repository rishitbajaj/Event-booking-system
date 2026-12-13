import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { eventsApi } from '../api';
import { errorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { hasStarted } from '../utils/eventRules';
import { categoryStyle, formatDateTime, formatPrice } from '../utils/format';
import EventFormModal from '../components/EventFormModal';
import AddSeatsModal from '../components/AddSeatsModal';
import Modal from '../components/Modal';
import { EmptyState, ErrorBanner, Spinner, dangerButton, primaryButton, secondaryButton } from '../components/ui';

// Admins also see past events: search from the epoch.
const ALL_EVENTS = { from: new Date(0).toISOString() };

/** Admin console: create, edit, delete events and add seats. */
export default function AdminPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState(null); // { type: 'create'|'edit'|'seats'|'delete', event? }
  const close = () => setDialog(null);

  const { data: events = [], isLoading, error } = useQuery({
    queryKey: ['events', 'admin'],
    queryFn: () => eventsApi.search(ALL_EVENTS),
  });

  /** Wraps an API call: refresh lists, toast, close dialog. Errors propagate to the dialog. */
  const run = async (promise, message) => {
    await promise;
    await queryClient.invalidateQueries({ queryKey: ['events'] });
    toast.success(message);
    close();
  };

  const deleteMutation = useMutation({
    mutationFn: (id) => eventsApi.remove(id),
    onSuccess: () => run(Promise.resolve(), 'Event deleted'),
    onError: (err) => toast.error(errorMessage(err)),
  });

  const upcoming = events.filter((e) => !hasStarted(e));
  const totalSeats = upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Manage events</h1>
          <p className="text-white/55">
            {upcoming.length} upcoming · {totalSeats.toLocaleString('en-IN')} seats on sale
          </p>
        </div>
        <button type="button" onClick={() => setDialog({ type: 'create' })} className={primaryButton}>
          ＋ New event
        </button>
      </div>

      {error && <ErrorBanner>{errorMessage(error)}</ErrorBanner>}

      {isLoading ? (
        <Spinner />
      ) : events.length === 0 ? (
        <EmptyState icon="🗓️" title="No events yet">
          Create your first event to get started.
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white/[0.04] shadow-sm ring-1 ring-white/10">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/5 text-sm">
              <thead className="bg-white/[0.03] text-left text-xs font-semibold tracking-wide text-white/55 uppercase">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {events.map((event) => {
                  const past = hasStarted(event);
                  return (
                    <tr key={event.id} className={past ? 'bg-white/[0.02] text-white/40' : ''}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{categoryStyle(event.category).emoji}</span>
                          <div>
                            <div className={`font-semibold ${past ? '' : 'text-white'}`}>{event.name}</div>
                            <div className="text-xs text-white/40">
                              <span className="font-mono">{event.eventCode}</span> · {event.venue}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDateTime(event.dateTime)}
                        {past && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-white/55">PAST</span>}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">{formatPrice(event.ticketPrice)}</td>
                      <td className={`px-4 py-3 text-right font-semibold ${event.seatsAvailable === 0 ? 'text-rose-300' : ''}`}>
                        {event.seatsAvailable === 0 ? 'Sold out' : event.seatsAvailable}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5 whitespace-nowrap">
                          <button type="button" onClick={() => setDialog({ type: 'seats', event })} className="rounded-lg px-2.5 py-1.5 font-medium text-emerald-300 hover:bg-emerald-500/15">
                            + Seats
                          </button>
                          <button type="button" onClick={() => setDialog({ type: 'edit', event })} className="rounded-lg px-2.5 py-1.5 font-medium text-violet-300 hover:bg-violet-500/15">
                            Edit
                          </button>
                          <button type="button" onClick={() => setDialog({ type: 'delete', event })} className="rounded-lg px-2.5 py-1.5 font-medium text-rose-300 hover:bg-rose-500/15">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {dialog?.type === 'create' && (
        <EventFormModal onClose={close} onSubmit={(body) => run(eventsApi.create(body), 'Event created')} />
      )}
      {dialog?.type === 'edit' && (
        <EventFormModal
          event={dialog.event}
          onClose={close}
          onSubmit={(body) => run(eventsApi.update(dialog.event.id, body), 'Event updated')}
        />
      )}
      {dialog?.type === 'seats' && (
        <AddSeatsModal
          event={dialog.event}
          onClose={close}
          onSubmit={(seats) => run(eventsApi.addSeats(dialog.event.id, seats), `Added ${seats} seats`)}
        />
      )}
      {dialog?.type === 'delete' && (
        <Modal title="Delete event?" onClose={close}>
          <p className="text-white/70">
            Delete <span className="font-semibold">{dialog.event.name}</span>? Any confirmed bookings for it will be cancelled. This cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={close} className={secondaryButton}>
              Keep event
            </button>
            <button type="button" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(dialog.event.id)} className={dangerButton}>
              {deleteMutation.isPending ? 'Deleting…' : 'Delete event'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
