import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventFormModal from './EventFormModal';
import { inDays, makeEvent } from '../test/fixtures';

describe('EventFormModal', () => {
  it('creates an event with every field, converting numbers and the local date to ISO', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<EventFormModal onSubmit={onSubmit} onClose={vi.fn()} />);

    await userEvent.type(screen.getByLabelText('Event code'), 'NEW-1');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'sports');
    await userEvent.type(screen.getByLabelText('Name'), 'Derby');
    await userEvent.type(screen.getByLabelText('Venue'), 'Stadium');
    await userEvent.type(screen.getByLabelText('Date & time'), '2030-05-01T18:30');
    await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '450');
    await userEvent.type(screen.getByLabelText('Seats available'), '1000');
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(onSubmit).toHaveBeenCalledWith({
      eventCode: 'NEW-1',
      category: 'sports',
      name: 'Derby',
      venue: 'Stadium',
      dateTime: new Date('2030-05-01T18:30').toISOString(),
      ticketPrice: 450,
      seatsAvailable: 1000,
    });
  });

  it('when editing, sends only the fields that changed', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<EventFormModal event={makeEvent({ ticketPrice: 1500 })} onSubmit={onSubmit} onClose={vi.fn()} />);

    const price = screen.getByLabelText('Ticket price (₹)');
    await userEvent.clear(price);
    await userEvent.type(price, '1800');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSubmit).toHaveBeenCalledWith({ ticketPrice: 1800 });
  });

  it('lets an admin rename a past event without re-validating its date', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<EventFormModal event={makeEvent({ dateTime: inDays(-3) })} onSubmit={onSubmit} onClose={vi.fn()} />);

    const name = screen.getByLabelText('Name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Renamed');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Renamed' });
  });

  it('shows the API error (e.g. duplicate code) and keeps the form open', async () => {
    const onSubmit = vi.fn().mockRejectedValue({ response: { data: { error: 'Event code ROCK-1 already exists' } } });
    render(<EventFormModal event={makeEvent()} onSubmit={onSubmit} onClose={vi.fn()} />);

    const code = screen.getByLabelText('Event code');
    await userEvent.clear(code);
    await userEvent.type(code, 'ROCK-1x');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });
});
