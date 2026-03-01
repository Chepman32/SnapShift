import type { FormatConversion, ImageFormat } from '../types/image';

export const FORMAT_LABELS: Record<ImageFormat, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  webp: 'WEBP',
  heic: 'HEIC',
};

export const FORMAT_MIME: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  heic: 'image/heic',
};

export const FORMAT_EXTENSIONS: Record<ImageFormat, string> = {
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp',
  heic: 'heic',
};

export const FORMAT_ICON: Record<ImageFormat, string> = {
  png: 'image',
  jpeg: 'camera',
  webp: 'aperture',
  heic: 'smartphone',
};

export interface ConversionPresetMeta {
  title: string;
  subtitle: string;
  icon: string;
}

export const CONVERSIONS: FormatConversion[] = [
  { id: 'compatible-jpeg', source: 'jpeg', target: 'jpeg' },
  { id: 'compact-webp', source: 'webp', target: 'webp' },
];

const conversionPresetMeta: Record<string, ConversionPresetMeta> = {
  'compatible-jpeg': {
    title: 'Universal',
    subtitle: 'Balanced size + compatibility',
    icon: 'globe',
  },
  'compact-webp': {
    title: 'Max Reduction',
    subtitle: 'Smallest files for bulk sharing',
    icon: 'minimize-2',
  },
};

const fallbackPreset: ConversionPresetMeta = {
  title: 'Custom',
  subtitle: 'Output optimization',
  icon: 'sliders',
};

export const getConversionPresetMeta = (conversionId: string): ConversionPresetMeta => {
  return conversionPresetMeta[conversionId] ?? fallbackPreset;
};

export const parseImageFormatFromName = (
  fileNameOrUri: string,
): ImageFormat | undefined => {
  const lower = fileNameOrUri.toLowerCase();

  if (lower.endsWith('.png')) {
    return 'png';
  }

  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
    return 'jpeg';
  }

  if (lower.endsWith('.webp')) {
    return 'webp';
  }

  if (lower.endsWith('.heic') || lower.endsWith('.heif')) {
    return 'heic';
  }

  return undefined;
};

export const detectFormatFromMime = (mimeType?: string): ImageFormat | undefined => {
  if (!mimeType) {
    return undefined;
  }

  const lower = mimeType.toLowerCase();

  if (lower.includes('png')) {
    return 'png';
  }

  if (lower.includes('jpeg') || lower.includes('jpg')) {
    return 'jpeg';
  }

  if (lower.includes('webp')) {
    return 'webp';
  }

  if (lower.includes('heic') || lower.includes('heif')) {
    return 'heic';
  }

  return undefined;
};
