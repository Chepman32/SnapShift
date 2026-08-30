export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'heic';

export type QualityLevel = 'low' | 'medium' | 'high' | 'maximum';

export interface ImageMetadata {
  width: number;
  height: number;
  size: number;
  format: ImageFormat;
  fileName: string;
  createdAt?: string;
  modifiedAt?: string;
  colorSpace?: string;
  dpi?: number;
  bitDepth?: number;
  exif?: Record<string, unknown>;
}

export interface SelectedImage {
  id: string;
  uri: string;
  sourceUri: string;
  fileName: string;
  format: ImageFormat;
  size: number;
  width: number;
  height: number;
  metadata?: ImageMetadata;
  thumbnailUri?: string;
  selected?: boolean;
}

export interface ConvertedImage extends SelectedImage {
  sourceId: string;
  outputUri: string;
  outputFormat: ImageFormat;
  convertedAt: string;
  quality: QualityLevel;
  originalSize: number;
  outputSize: number;
  conversionDurationMs: number;
}

export interface ConversionFailure {
  id: string;
  sourceId: string;
  fileName: string;
  reason: string;
}

export interface ConversionResult {
  conversionId: string;
  sourceFormat: ImageFormat;
  targetFormat: ImageFormat;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  successful: ConvertedImage[];
  failed: ConversionFailure[];
  cancelled?: boolean;
}

export interface ConversionProgress {
  conversionId: string;
  total: number;
  completed: number;
  failed: number;
  currentIndex: number;
  currentImageId?: string;
  startedAt: number;
  elapsedMs: number;
  throughput: number;
  percentage: number;
}

export interface FormatConversion {
  id: string;
  source: ImageFormat;
  target: ImageFormat;
}

export interface AppSettings {
  quality: QualityLevel;
  preserveMetadata: boolean;
  autoSaveToPhotos: boolean;
  fileNamingPattern: 'keep-original' | 'suffix' | 'timestamp' | 'custom';
  customPattern: string;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  theme: 'light' | 'dark' | 'system';
  language: 'en' | 'ru' | 'system';
  analyticsEnabled: boolean;
}

export interface HistoryItem {
  id: string;
  sourceFormat: ImageFormat;
  targetFormat: ImageFormat;
  totalImages: number;
  successCount: number;
  failedCount: number;
  totalSizeBefore: number;
  totalSizeAfter: number;
  durationMs: number;
  createdAt: string;
  images: ConvertedImage[];
  failures: ConversionFailure[];
}

export interface HistoryFilter {
  query: string;
  dateRange: 'all' | 'today' | 'week' | 'month' | 'custom';
  formatPairs: string[];
  minSizeMb?: number;
  maxSizeMb?: number;
}
