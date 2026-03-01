import { formatBytes } from '../src/utils/formatters';
import { historyService } from '../src/services/history/historyService';
import type { HistoryItem } from '../src/types/image';

describe('formatBytes', () => {
  it('formats byte units correctly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
  });
});

describe('historyService.filterHistory', () => {
  const sample: HistoryItem[] = [
    {
      id: '1',
      sourceFormat: 'png',
      targetFormat: 'jpeg',
      totalImages: 2,
      successCount: 2,
      failedCount: 0,
      totalSizeBefore: 2400000,
      totalSizeAfter: 1200000,
      durationMs: 1000,
      createdAt: new Date().toISOString(),
      images: [],
      failures: [],
    },
  ];

  it('filters by query', () => {
    const result = historyService.filterHistory(sample, {
      query: '1',
      dateRange: 'all',
      formatPairs: [],
      minSizeMb: undefined,
      maxSizeMb: undefined,
    });

    expect(result).toHaveLength(1);
  });

  it('filters by format pair', () => {
    const result = historyService.filterHistory(sample, {
      query: '',
      dateRange: 'all',
      formatPairs: ['jpeg-png'],
      minSizeMb: undefined,
      maxSizeMb: undefined,
    });

    expect(result).toHaveLength(0);
  });
});
