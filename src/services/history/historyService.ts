import { subDays } from 'date-fns';
import type { HistoryFilter, HistoryItem } from '../../types/image';

const normalize = (value: string) => value.trim().toLowerCase();

const matchesDateRange = (createdAt: string, dateRange: HistoryFilter['dateRange']): boolean => {
  const created = new Date(createdAt);
  const now = new Date();

  switch (dateRange) {
    case 'today':
      return created.toDateString() === now.toDateString();
    case 'week':
      return created >= subDays(now, 7);
    case 'month':
      return created >= subDays(now, 30);
    case 'custom':
    case 'all':
    default:
      return true;
  }
};

export const historyService = {
  filterHistory: (items: HistoryItem[], filter: HistoryFilter): HistoryItem[] => {
    const query = normalize(filter.query);

    return items.filter(item => {
      const matchesQuery =
        query.length === 0 ||
        normalize(item.id).includes(query) ||
        item.images.some(image => normalize(image.fileName).includes(query));

      const pair = `${item.sourceFormat}-${item.targetFormat}`;
      const matchesFormat =
        filter.formatPairs.length === 0 || filter.formatPairs.includes(pair);

      const sizeMb = item.totalSizeAfter / (1024 * 1024);
      const aboveMin =
        filter.minSizeMb === undefined || Number.isNaN(filter.minSizeMb)
          ? true
          : sizeMb >= filter.minSizeMb;
      const belowMax =
        filter.maxSizeMb === undefined || Number.isNaN(filter.maxSizeMb)
          ? true
          : sizeMb <= filter.maxSizeMb;

      return (
        matchesQuery &&
        matchesFormat &&
        matchesDateRange(item.createdAt, filter.dateRange) &&
        aboveMin &&
        belowMax
      );
    });
  },

  sortHistory: (items: HistoryItem[]): HistoryItem[] => {
    return [...items].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  paginate: (items: HistoryItem[], page: number, pageSize: number): HistoryItem[] => {
    const start = page * pageSize;
    return items.slice(start, start + pageSize);
  },
};
