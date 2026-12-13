import { describe, expect, it } from 'vitest';
import { SORT_OPTIONS, sortEvents } from './sortEvents';
import { inDays, makeEvent } from '../test/fixtures';

const a = makeEvent({ id: 'a', name: 'A', ticketPrice: 500, dateTime: inDays(10) });
const b = makeEvent({ id: 'b', name: 'B', ticketPrice: 2000, dateTime: inDays(2) });
const c = makeEvent({ id: 'c', name: 'C', ticketPrice: 500, dateTime: inDays(5) });
const names = (list) => list.map((e) => e.name);

describe('sortEvents', () => {
  it('sorts soonest first by default', () => {
    expect(names(sortEvents([a, b, c]))).toEqual(['B', 'C', 'A']);
  });

  it('sorts by price, cheapest first, breaking ties by date', () => {
    expect(names(sortEvents([a, b, c], 'price-asc'))).toEqual(['C', 'A', 'B']);
  });

  it('sorts by price, most expensive first, breaking ties by date', () => {
    expect(names(sortEvents([a, b, c], 'price-desc'))).toEqual(['B', 'C', 'A']);
  });

  it('falls back to date order for an unknown mode', () => {
    expect(names(sortEvents([a, b, c], 'nonsense'))).toEqual(['B', 'C', 'A']);
  });

  it('does not mutate the input array', () => {
    const input = [a, b, c];
    sortEvents(input, 'price-desc');
    expect(names(input)).toEqual(['A', 'B', 'C']);
  });

  it('exposes labelled options for the UI, defaulting to date', () => {
    expect(SORT_OPTIONS[0]).toEqual({ value: 'date', label: 'Soonest' });
    expect(SORT_OPTIONS.map((o) => o.value)).toEqual(['date', 'price-asc', 'price-desc']);
  });
});
