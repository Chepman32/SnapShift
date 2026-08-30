import type { HistoryFilter } from '../types/image';

export const emptyHistoryFilter: HistoryFilter = {
  query: '',
  dateRange: 'all',
  formatPairs: [],
  minSizeMb: undefined,
  maxSizeMb: undefined,
};

export const countActiveHistoryFilters = (filter: HistoryFilter): number =>
  Number(filter.query.trim().length > 0) +
  Number(filter.dateRange !== 'all') +
  Number(filter.formatPairs.length > 0) +
  Number(filter.maxSizeMb !== undefined) +
  Number(filter.minSizeMb !== undefined);
