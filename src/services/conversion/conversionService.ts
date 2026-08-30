import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import RNFS from 'react-native-fs';
import { RNImageConverter } from '../../native-modules/RNImageConverter';
import type {
  AppSettings,
  ConversionFailure,
  ConversionProgress,
  ConversionResult,
  ConvertedImage,
  FormatConversion,
  SelectedImage,
} from '../../types/image';
import { id } from '../../utils/id';

export interface ConversionCallbacks {
  onProgress?: (progress: ConversionProgress) => void;
  onCurrentImage?: (imageId: string) => void;
}

export interface ConversionOptions {
  saveToPhotos?: boolean;
}

const nowIso = (): string => new Date().toISOString();

const calculateThroughput = (completed: number, startedAt: number): number => {
  const elapsedSeconds = Math.max((Date.now() - startedAt) / 1000, 0.001);
  return Number((completed / elapsedSeconds).toFixed(2));
};

export class ConversionCancelledError extends Error {
  constructor() {
    super('Conversion cancelled by user');
    this.name = 'ConversionCancelledError';
  }
}

export const conversionService = {
  validateSelection: async (images: SelectedImage[]) => {
    if (images.length === 0) {
      throw new Error('No images selected');
    }

    const invalid: string[] = [];
    for (const image of images) {
      if (image.uri.startsWith('content://')) {
        continue;
      }

      const path = image.uri.startsWith('file://') ? image.uri.replace('file://', '') : image.uri;
      const exists = await RNFS.exists(path);
      if (!exists) {
        invalid.push(image.fileName);
      }
    }

    if (invalid.length > 0) {
      throw new Error(`Unreadable files: ${invalid.join(', ')}`);
    }
  },

  estimateRequiredStorage: (images: SelectedImage[], qualityBoost = 1.15): number => {
    return images.reduce((total, image) => total + image.size * qualityBoost, 0);
  },

  checkAvailableStorage: async (requiredBytes: number): Promise<boolean> => {
    const free = await RNFS.getFSInfo();
    return free.freeSpace > requiredBytes;
  },

  convertImages: async (
    images: SelectedImage[],
    conversion: FormatConversion,
    settings: AppSettings,
    callbacks?: ConversionCallbacks,
    signal?: AbortSignal,
    options?: ConversionOptions,
  ): Promise<ConversionResult> => {
    const conversionId = id('conversion');
    const startedAtMs = Date.now();
    const startedAt = nowIso();
    const successful: ConvertedImage[] = [];
    const failed: ConversionFailure[] = [];

    for (let index = 0; index < images.length; index += 1) {
      if (signal?.aborted) {
        throw new ConversionCancelledError();
      }

      const image = images[index];
      callbacks?.onCurrentImage?.(image.id);
      const imageStart = Date.now();

      try {
        const sourcePath = image.uri.startsWith('file://') ? image.uri.replace('file://', '') : image.uri;
        let originalSize = image.size;

        try {
          const sourceStat = await RNFS.stat(sourcePath);
          const measuredSize = Number(sourceStat.size);
          if (Number.isFinite(measuredSize) && measuredSize >= 0) {
            originalSize = measuredSize;
          }
        } catch {
          // Image picker metadata is used only when the local file cannot be stat'ed.
        }

        if (originalSize === 0) {
          try {
            const sourceMetadata = await RNImageConverter.getImageMetadata(image.uri);
            const measuredSize = Number(sourceMetadata.size);
            if (Number.isFinite(measuredSize) && measuredSize > 0) {
              originalSize = measuredSize;
            }
          } catch {
            // The picker-provided size remains the final fallback for unreadable content URIs.
          }
        }

        const conversionResult = await RNImageConverter.convertImage(
          image.uri,
          conversion.target,
          settings.quality,
          settings,
        );

        const outputUri = conversionResult.outputPath.startsWith('file://')
          ? conversionResult.outputPath
          : `file://${conversionResult.outputPath}`;

        const outputStat = await RNFS.stat(conversionResult.outputPath);

        const converted: ConvertedImage = {
          ...image,
          sourceId: image.id,
          outputUri,
          outputFormat: conversion.target,
          convertedAt: nowIso(),
          quality: settings.quality,
          originalSize,
          outputSize: Number(outputStat.size),
          conversionDurationMs: Date.now() - imageStart,
          format: conversion.target,
          uri: outputUri,
          sourceUri: image.uri,
        };

        successful.push(converted);
      } catch (error) {
        failed.push({
          id: id('failure'),
          sourceId: image.id,
          fileName: image.fileName,
          reason: error instanceof Error ? error.message : 'Unknown conversion failure',
        });
      }

      const completed = successful.length + failed.length;
      const elapsedMs = Date.now() - startedAtMs;

      callbacks?.onProgress?.({
        conversionId,
        total: images.length,
        completed,
        failed: failed.length,
        currentIndex: index,
        currentImageId: image.id,
        startedAt: startedAtMs,
        elapsedMs,
        throughput: calculateThroughput(completed, startedAtMs),
        percentage: Math.round((completed / images.length) * 100),
      });
    }

    const completedAt = nowIso();

    const result: ConversionResult = {
      conversionId,
      sourceFormat: conversion.source,
      targetFormat: conversion.target,
      startedAt,
      completedAt,
      durationMs: Date.now() - startedAtMs,
      successful,
      failed,
    };

    const shouldSaveToPhotos = options?.saveToPhotos ?? settings.autoSaveToPhotos;
    if (shouldSaveToPhotos && successful.length > 0) {
      await conversionService.saveToPhotoLibrary(successful.map(item => item.outputUri));
    }

    return result;
  },

  saveToPhotoLibrary: async (uris: string[]) => {
    await Promise.all(
      uris.map(async uri => {
        try {
          await CameraRoll.saveAsset(uri, { type: 'photo' });
        } catch {
          // Non-fatal: users can still access reduced files in app storage.
        }
      }),
    );
  },
};
