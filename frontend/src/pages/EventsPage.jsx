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

/** Dashboard: upcoming events with search/filters and booking. */
export default function EventsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [booking, setBooking] = useState(null);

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
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-10 text-white shadow-lg sm:px-10">
        <div className="absolute -top-16 -right-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <p className="relative text-sm font-semibold tracking-widest text-indigo-200 uppercase">Hi {user.name.split(' ')[0]} 👋</p>
        <h1 className="relative mt-2 text-3xl font-extrabold sm:text-4xl">What are you going to next?</h1>
        <p className="relative mt-2 max-w-xl text-indigo-100">Browse upcoming concerts, conferences, sports and theatre — then grab your seats before they’re gone.</p>
      </section>

      <EventFilters filters={filters} onChange={setFilters} onReset={() => setFilters(EMPTY_FILTERS)} />

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800">
          {hasFilters ? 'Search results' : 'Upcoming events'}
          <span className="ml-2 text-sm font-medium text-slate-400">{events.length}</span>
        </h2>
        {isFetching && !isLoading && <span className="text-xs text-slate-400">Updating…</span>}
      </div>

      {error && <ErrorBanner>{errorMessage(error)}</ErrorBanner>}

      {isLoading ? (
        <Spinner label="Loading events…" />
      ) : events.length === 0 ? (
        <EmptyState icon="🔭" title={hasFilters ? 'No events match your filters' : 'No upcoming events yet'}>
          {hasFilters ? 'Try widening the date or price range.' : <>Check back soon, or look at <Link className="text-indigo-600" to="/bookings">your bookings</Link>.</>}
        </EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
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
