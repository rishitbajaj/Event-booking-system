import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../context/ToastContext';
import MyBookingsPage from './MyBookingsPage';
import { bookingsApi } from '../api';
import { inDays, makeBooking, makeEvent } from '../test/fixtures';

vi.mock('../api', () => ({ bookingsApi: { mine: vi.fn(), cancel: vi.fn() } }));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <MyBookingsPage />
        </ToastProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

const rowFor = (name) => screen.getByRole('heading', { name }).closest('li');

describe('MyBookingsPage', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shows Cancel only on bookings that can still be cancelled', async () => {
    bookingsApi.mine.mockResolvedValue([
      makeBooking({ id: 'b1', event: makeEvent({ name: 'Upcoming Show' }) }),
      makeBooking({ id: 'b2', status: 'cancelled', event: makeEvent({ name: 'Cancelled Show' }) }),
      makeBooking({ id: 'b3', event: makeEvent({ name: 'Past Show', dateTime: inDays(-2) }) }),
    ]);
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Upcoming Show' })).toBeInTheDocument();
    expect(within(rowFor('Upcoming Show')).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(within(rowFor('Cancelled Show')).queryByRole('button', { name: 'Cancel' })).toBeNull();
    expect(within(rowFor('Past Show')).queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('cancels a booking after confirmation', async () => {
    bookingsApi.mine.mockResolvedValue([makeBooking({ id: 'b1', event: makeEvent({ name: 'Upcoming Show' }) })]);
    bookingsApi.cancel.mockResolvedValue({});
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel' }));

    expect(bookingsApi.cancel).toHaveBeenCalledWith('b1');
    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
  });

  it('shows an empty state when there are no bookings', async () => {
    bookingsApi.mine.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
  });
});
