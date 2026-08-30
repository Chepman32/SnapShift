import { formatBytes, formatDateLabel, formatRelativeTime } from '../src/utils/formatters';
import { historyService } from '../src/services/history/historyService';
import type { HistoryItem } from '../src/types/image';

describe('formatBytes', () => {
  it('formats byte units correctly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
    expect(formatBytes(1024 * 1024 * 1024)).toBe('1.0 GB');
    expect(formatBytes(Number.NaN)).toBe('0 B');
  });
});

describe('date formatters', () => {
  it('labels current and previous calendar days', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    expect([formatDateLabel(new Date().toISOString()), formatDateLabel(yesterday.toISOString())]).toEqual([
      'Today',
      'Yesterday',
    ]);
  });

  it('formats historical dates and relative times', () => {
    expect([formatDateLabel('2020-01-02T12:00:00.000Z'), formatRelativeTime('2020-01-02T12:00:00.000Z')]).toEqual([
      'Jan 2, 2020',
      expect.stringMatching(/ago$/),
    ]);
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

  it('filters by a converted file name and output-size range', () => {
    const result = historyService.filterHistory(
      [
        {
          ...sample[0],
          totalSizeAfter: 2 * 1024 * 1024,
          images: [
            {
              id: 'image-1',
              sourceId: 'image-1',
              uri: 'file:///tmp/reduced.webp',
              sourceUri: 'file:///tmp/source.jpg',
              outputUri: 'file:///tmp/reduced.webp',
              fileName: 'Summer-beach.jpg',
              format: 'webp',
              outputFormat: 'webp',
              size: 2 * 1024 * 1024,
              originalSize: 3 * 1024 * 1024,
              outputSize: 2 * 1024 * 1024,
              width: 100,
              height: 100,
              quality: 'high',
              convertedAt: new Date().toISOString(),
              conversionDurationMs: 100,
            },
          ],
        },
      ],
      {
        query: 'beach',
        dateRange: 'today',
        formatPairs: ['png-jpeg'],
        minSizeMb: 1.5,
        maxSizeMb: 2.5,
      },
    );

    expect(result).toHaveLength(1);
  });

  it('filters out entries outside requested recent date ranges', () => {
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

    const result = historyService.filterHistory(
      [{ ...sample[0], createdAt: twoWeeksAgo.toISOString() }],
      {
        query: '',
        dateRange: 'week',
        formatPairs: [],
        minSizeMb: undefined,
        maxSizeMb: undefined,
      },
    );

    expect(result).toHaveLength(0);
  });

  it('keeps entries that fall within the requested month', () => {
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

    const result = historyService.filterHistory(
      [{ ...sample[0], createdAt: twoWeeksAgo.toISOString() }],
      {
        query: '',
        dateRange: 'month',
        formatPairs: [],
        minSizeMb: undefined,
        maxSizeMb: undefined,
      },
    );

    expect(result).toHaveLength(1);
  });
});
