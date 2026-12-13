import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingModal from './BookingModal';
import { makeEvent } from '../test/fixtures';

const total = () => screen.getByTestId('booking-total').textContent.replace(/\s/g, '');

describe('BookingModal', () => {
  it('starts at 1 ticket and updates the total as the count changes', async () => {
    render(<BookingModal event={makeEvent({ ticketPrice: 1500 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(total()).toBe('₹1,500');

    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));
    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));

    expect(screen.getByLabelText('Number of tickets')).toHaveValue(3);
    expect(total()).toBe('₹4,500');
  });

  it('does not let the stepper go above the seats available', async () => {
    render(<BookingModal event={makeEvent({ seatsAvailable: 2 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    const more = screen.getByRole('button', { name: 'More tickets' });
    await userEvent.click(more);
    expect(more).toBeDisabled();
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(2);
  });

  it('lets the stepper reach every available seat (no hidden per-order cap)', async () => {
    render(<BookingModal event={makeEvent({ seatsAvailable: 12 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    const more = screen.getByRole('button', { name: 'More tickets' });
    for (let i = 0; i < 11; i += 1) await userEvent.click(more);
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(12);
    expect(more).toBeDisabled();
  });

  it('blocks submission for a typed count above the seats available', async () => {
    render(<BookingModal event={makeEvent({ seatsAvailable: 2 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByLabelText('Number of tickets');
    await userEvent.clear(input);
    await userEvent.type(input, '5');

    expect(screen.getByText('Only 2 seats left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });

  it('submits the chosen ticket count', async () => {
    const onConfirm = vi.fn().mockResolvedValue({});
    render(<BookingModal event={makeEvent()} onConfirm={onConfirm} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the API error message when booking fails', async () => {
    const onConfirm = vi.fn().mockRejectedValue({ response: { data: { error: 'This event is sold out' } } });
    render(<BookingModal event={makeEvent()} onConfirm={onConfirm} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event is sold out');
  });
});
