import { countActiveHistoryFilters } from '../src/utils/historyFilters';

describe('history filter summary', () => {
  it('counts each active filter group once', () => {
    expect(
      countActiveHistoryFilters({
        query: 'trip',
        dateRange: 'week',
        formatPairs: ['png-webp', 'jpeg-webp'],
        maxSizeMb: 20,
      }),
    ).toBe(4);
  });

  it('reports zero for the default filter', () => {
    expect(
      countActiveHistoryFilters({
        query: '',
        dateRange: 'all',
        formatPairs: [],
      }),
    ).toBe(0);
  });
});
