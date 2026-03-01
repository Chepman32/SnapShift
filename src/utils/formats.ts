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

export const CONVERSIONS: FormatConversion[] = [
  { id: 'png-jpeg', source: 'png', target: 'jpeg' },
  { id: 'png-webp', source: 'png', target: 'webp' },
  { id: 'jpeg-png', source: 'jpeg', target: 'png' },
  { id: 'jpeg-webp', source: 'jpeg', target: 'webp' },
  { id: 'heic-png', source: 'heic', target: 'png' },
  { id: 'heic-jpeg', source: 'heic', target: 'jpeg' },
  { id: 'webp-png', source: 'webp', target: 'png' },
  { id: 'webp-jpeg', source: 'webp', target: 'jpeg' },
];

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
