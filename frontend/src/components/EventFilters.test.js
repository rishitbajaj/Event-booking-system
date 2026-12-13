import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, toSearchParams } from './EventFilters';

describe('toSearchParams', () => {
  it('drops empty filters', () => {
    expect(toSearchParams(EMPTY_FILTERS)).toEqual({});
  });

  it('trims text and keeps category and prices', () => {
    expect(toSearchParams({ ...EMPTY_FILTERS, name: '  jazz ', category: 'concert', minPrice: '100', maxPrice: '0' })).toEqual({
      name: 'jazz',
      category: 'concert',
      minPrice: '100',
      maxPrice: '0',
    });
  });

  it('expands date-only values to the start and end of the day', () => {
    const params = toSearchParams({ ...EMPTY_FILTERS, from: '2027-01-10', to: '2027-01-12' });
    expect(new Date(params.from)).toEqual(new Date('2027-01-10T00:00:00'));
    expect(new Date(params.to)).toEqual(new Date('2027-01-12T23:59:59.999'));
  });
});
