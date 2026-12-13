import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { eventsApi } from '../api';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EventCard from '../components/EventCard';
import BookingModal from '../components/BookingModal';
import EventFilters from '../components/EventFilters';
import { EMPTY_FILTERS, toSearchParams } from '../utils/searchParams';
import { EmptyState, ErrorBanner, Spinner } from '../components/ui';
import useDebounce from '../hooks/useDebounce';
import { SORT_OPTIONS, sortEvents } from '../utils/sortEvents';

/** Dashboard: upcoming events with search/filters and booking. */
export default function EventsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [booking, setBooking] = useState(null);
  const [sortMode, setSortMode] = useState('date');

  const params = toSearchParams(useDebounce(filters));
  const hasFilters = Object.keys(params).length > 0;

  const { data: events = [], isLoading, isFetching, error } = useQuery({
    queryKey: ['events', params],
    // Plain list endpoint when unfiltered; search endpoint otherwise.
    queryFn: () => (hasFilters ? eventsApi.search(params) : eventsApi.listUpcoming()),
    placeholderData: keepPreviousData,
  });

  const bookMutation = useMutation({
    mutationFn: ({ eventId, tickets }) => eventsApi.book(eventId, tickets),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setBooking(null);
      toast.success(`Booked ${result.tickets} ticket${result.tickets > 1 ? 's' : ''} for ${result.event.name}!`);
    },
  });

  return (
    <div className="space-y-6">
      <section className="animate-rise pt-4 pb-2">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-semibold tracking-widest text-white/70 uppercase ring-1 ring-white/10">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Hi {user.name.split(' ')[0]} 👋
        </p>
        <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[1.05] font-extrabold tracking-tight text-white sm:text-6xl">
          Your next <span className="text-gradient">unforgettable night</span> starts here.
        </h1>
        <p className="mt-4 max-w-xl text-base text-white/55 sm:text-lg">
          Concerts, conferences, sports and theatre. Find the moment, grab your seats before they’re gone.
        </p>
      </section>

      <EventFilters filters={filters} onChange={setFilters} onReset={() => setFilters(EMPTY_FILTERS)} />

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">
          {hasFilters ? 'Search results' : 'Upcoming events'}
          <span className="ml-2 text-sm font-medium text-white/40">{events.length}</span>
        </h2>
        <div className="flex items-center gap-3">
          {isFetching && !isLoading && <span className="text-xs text-white/40">Updating…</span>}
          <label className="flex items-center gap-2 text-xs font-semibold tracking-wide text-white/50 uppercase">
            Sort by
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value)}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm font-medium tracking-normal text-white normal-case outline-none focus:border-fuchsia-400/60"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {error && <ErrorBanner>{errorMessage(error)}</ErrorBanner>}

      {isLoading ? (
        <Spinner label="Loading events…" />
      ) : events.length === 0 ? (
        <EmptyState icon="🔭" title={hasFilters ? 'No events match your filters' : 'No upcoming events yet'}>
          {hasFilters ? 'Try widening the date or price range.' : <>Check back soon, or look at <Link className="text-fuchsia-300" to="/bookings">your bookings</Link>.</>}
        </EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sortEvents(events, sortMode).map((event) => (
            <EventCard key={event.id} event={event} onBook={setBooking} />
          ))}
        </div>
      )}

      {booking && (
        <BookingModal
          event={booking}
          onClose={() => setBooking(null)}
          onConfirm={(tickets) => bookMutation.mutateAsync({ eventId: booking.id, tickets })}
        />
      )}
    </div>
  );
}
