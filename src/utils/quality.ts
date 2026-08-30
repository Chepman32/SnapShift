import type { ImageFormat, QualityLevel } from '../types/image';

export const QUALITY_TO_RATIO: Record<QualityLevel, number> = {
  low: 0.5,
  medium: 0.75,
  high: 0.9,
  maximum: 0.98,
};

const QUALITY_TO_MINIMUM_RATIO: Record<QualityLevel, number> = {
  low: 0.3,
  medium: 0.4,
  high: 0.5,
  maximum: 0.8,
};

const QUALITY_TO_TARGET_OUTPUT_RATIO: Record<QualityLevel, number> = {
  low: 0.3,
  medium: 0.4,
  high: 0.5,
  maximum: 0.7,
};

export interface CompressionProfile {
  initialQuality: number;
  minimumQuality: number;
  targetOutputRatio: number;
}

export const getCompressionProfile = (
  quality: QualityLevel,
  outputFormat: ImageFormat,
): CompressionProfile => {
  const baseTarget = QUALITY_TO_TARGET_OUTPUT_RATIO[quality];
  const targetOutputRatio =
    outputFormat === 'webp'
      ? Number(Math.max(0.3, baseTarget - 0.1).toFixed(2))
      : baseTarget;

  return {
    initialQuality: QUALITY_TO_RATIO[quality],
    minimumQuality: QUALITY_TO_MINIMUM_RATIO[quality],
    targetOutputRatio,
  };
};

export const QUALITY_LABELS: Record<QualityLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  maximum: 'Maximum',
};
