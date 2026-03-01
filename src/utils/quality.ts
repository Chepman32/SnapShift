import type { QualityLevel } from '../types/image';

export const QUALITY_TO_RATIO: Record<QualityLevel, number> = {
  low: 0.5,
  medium: 0.75,
  high: 0.9,
  maximum: 0.98,
};

export const QUALITY_LABELS: Record<QualityLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  maximum: 'Maximum',
};
