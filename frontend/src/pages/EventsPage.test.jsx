import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventsPage from './EventsPage';
import { eventsApi } from '../api';
import { renderWithProviders, signIn } from '../test/renderWithProviders';
import { makeEvent } from '../test/fixtures';

vi.mock('../api', () => ({
  eventsApi: { listUpcoming: vi.fn(), search: vi.fn(), book: vi.fn() },
}));

const rock = makeEvent({ id: 'e1', name: 'Rock Night', ticketPrice: 1000 });
const chess = makeEvent({ id: 'e2', name: 'Chess Open', category: 'sports', seatsAvailable: 0 });

describe('EventsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    signIn();
    eventsApi.listUpcoming.mockResolvedValue([rock, chess]);
    eventsApi.search.mockResolvedValue([chess]);
  });

  it('lists upcoming events from the plain list endpoint', async () => {
    renderWithProviders(<EventsPage />);
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Chess Open' })).toBeInTheDocument();
    expect(eventsApi.search).not.toHaveBeenCalled();
  });

  it('uses the search endpoint once a filter is applied', async () => {
    renderWithProviders(<EventsPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.click(screen.getByRole('button', { name: /sports/i }));

    expect(await screen.findByText('Search results')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith({ category: 'sports' });
  });

  it('books tickets through the modal and confirms with a toast', async () => {
    eventsApi.book.mockResolvedValue({ tickets: 2, event: rock });
    renderWithProviders(<EventsPage />);
    const card = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('article');

    await userEvent.click(within(card).getByRole('button', { name: 'Book' }));
    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(eventsApi.book).toHaveBeenCalledWith('e1', 2);
    expect(await screen.findByText(/booked 2 tickets for rock night/i)).toBeInTheDocument();
  });

  it('re-orders the events when a sort option is chosen', async () => {
    const cheap = makeEvent({ id: 'e3', name: 'Cheap Gig', ticketPrice: 200 });
    eventsApi.listUpcoming.mockResolvedValue([rock, cheap]);
    renderWithProviders(<EventsPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });
    const order = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);

    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'price-asc');
    expect(order()).toEqual(['Cheap Gig', 'Rock Night']);

    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'price-desc');
    expect(order()).toEqual(['Rock Night', 'Cheap Gig']);
  });

  it('shows an empty state when nothing matches', async () => {
    eventsApi.search.mockResolvedValue([]);
    renderWithProviders(<EventsPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByLabelText('Search by name'), 'zzz');

    expect(await screen.findByText('No events match your filters')).toBeInTheDocument();
  });
});
