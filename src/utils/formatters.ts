import { format, formatDistanceToNowStrict, isToday, isYesterday } from 'date-fns';

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }

  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let index = 0;

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }

  const precision = size < 10 && index > 0 ? 1 : 0;
  return `${size.toFixed(precision)} ${units[index]}`;
};

export const formatDateLabel = (dateValue: string): string => {
  const date = new Date(dateValue);
  if (isToday(date)) {
    return 'Today';
  }

  if (isYesterday(date)) {
    return 'Yesterday';
  }

  return format(date, 'MMM d, yyyy');
};

export const formatRelativeTime = (dateValue: string): string => {
  const date = new Date(dateValue);
  return `${formatDistanceToNowStrict(date)} ago`;
};

export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};
