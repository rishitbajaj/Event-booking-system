import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventCard from './EventCard';
import { inDays, makeEvent } from '../test/fixtures';

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent()} onBook={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText(/Arena, Pune/)).toBeInTheDocument();
    expect(screen.getByText('20 seats left')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is clicked', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: 'Book' }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables the button when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('disables the button when the event has started', () => {
    render(<EventCard event={makeEvent({ dateTime: inDays(-1) })} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: 'Event started' })).toBeDisabled();
  });
});
