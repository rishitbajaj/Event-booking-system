import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminPage from './AdminPage';
import { eventsApi } from '../api';
import { renderWithProviders, signIn } from '../test/renderWithProviders';
import { inDays, makeEvent } from '../test/fixtures';

vi.mock('../api', () => ({
  eventsApi: { search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
}));

const upcoming = makeEvent({ id: 'e1', name: 'Rock Night', seatsAvailable: 20 });
const past = makeEvent({ id: 'e2', name: 'Old Gig', dateTime: inDays(-5) });
const rowFor = (name) => screen.getByText(name).closest('tr');

describe('AdminPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    signIn({ id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'admin' });
    eventsApi.search.mockResolvedValue([past, upcoming]);
  });

  it('lists all events, including past ones', async () => {
    renderWithProviders(<AdminPage />);
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(within(rowFor('Old Gig')).getByText('PAST')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith({ from: new Date(0).toISOString() });
  });

  it('adds seats to an event', async () => {
    eventsApi.addSeats.mockResolvedValue({});
    renderWithProviders(<AdminPage />);
    await screen.findByText('Rock Night');

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: '+ Seats' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 50);
    expect(await screen.findByText('Added 50 seats')).toBeInTheDocument();
  });

  it('deletes an event after confirmation', async () => {
    eventsApi.remove.mockResolvedValue(undefined);
    renderWithProviders(<AdminPage />);
    await screen.findByText('Rock Night');

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete event' }));

    expect(eventsApi.remove).toHaveBeenCalledWith('e1');
    expect(await screen.findByText('Event deleted')).toBeInTheDocument();
  });

  it('opens the create form', async () => {
    renderWithProviders(<AdminPage />);
    await screen.findByText('Rock Night');

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));

    expect(screen.getByRole('dialog', { name: 'New event' })).toBeInTheDocument();
  });
});
