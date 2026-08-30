import { Image, NativeModules, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import type { AppSettings, ImageFormat, ImageMetadata, QualityLevel } from '../types/image';
import { getCompressionProfile } from '../utils/quality';

interface NativeConverterModule {
  convertImage: (
    sourcePath: string,
    outputFormat: ImageFormat,
    quality: number,
    options?: Record<string, unknown>,
  ) => Promise<{ outputPath: string; metadata: ImageMetadata }>;
  convertBatch: (
    sourcePaths: string[],
    outputFormat: ImageFormat,
    quality: number,
    options?: Record<string, unknown>,
  ) => Promise<{
    outputPaths: string[];
    failed: { sourcePath: string; reason: string }[];
  }>;
  getImageMetadata: (sourcePath: string) => Promise<ImageMetadata>;
  cancelConversion: (conversionId: string) => Promise<void>;
  getSupportedFormats: () => Promise<{
    input: ImageFormat[];
    output: ImageFormat[];
  }>;
}

const nativeModule = NativeModules.RNImageConverter as NativeConverterModule | undefined;

const getMetadataFallback = async (path: string): Promise<ImageMetadata> => {
  const filePath = path.startsWith('file://') ? path.replace('file://', '') : path;
  const stat = await RNFS.stat(filePath);

  const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    Image.getSize(
      path,
      (width, height) => resolve({ width, height }),
      error => reject(error),
    );
  }).catch(() => ({ width: 0, height: 0 }));

  const fileName = filePath.split('/').pop() ?? 'image';
  const extension = (fileName.split('.').pop() ?? 'jpg').toLowerCase();

  const formatMap: Record<string, ImageFormat> = {
    jpg: 'jpeg',
    jpeg: 'jpeg',
    png: 'png',
    webp: 'webp',
    heic: 'heic',
    heif: 'heic',
  };

  return {
    width: dimensions.width,
    height: dimensions.height,
    size: Number(stat.size),
    format: formatMap[extension] ?? 'jpeg',
    fileName,
    createdAt: String(stat.ctime),
    modifiedAt: String(stat.mtime),
  };
};

export const RNImageConverter = {
  hasNativeImplementation: Boolean(nativeModule),

  getSupportedFormats: async () => {
    if (nativeModule) {
      return nativeModule.getSupportedFormats();
    }

    return {
      input: ['png', 'jpeg', 'webp', 'heic'] as ImageFormat[],
      output: [] as ImageFormat[],
    };
  },

  getImageMetadata: async (sourcePath: string): Promise<ImageMetadata> => {
    if (nativeModule) {
      return nativeModule.getImageMetadata(sourcePath);
    }

    return getMetadataFallback(sourcePath);
  },

  convertImage: async (
    sourcePath: string,
    outputFormat: ImageFormat,
    quality: QualityLevel,
    settings: AppSettings,
  ) => {
    const profile = getCompressionProfile(quality, outputFormat);

    if (!nativeModule) {
      throw new Error(`Image conversion is unavailable on ${Platform.OS} without a native encoder.`);
    }

    return nativeModule.convertImage(sourcePath, outputFormat, profile.initialQuality, {
      preserveMetadata: settings.preserveMetadata,
      minimumQuality: profile.minimumQuality,
      targetOutputRatio: profile.targetOutputRatio,
    });
  },

  convertBatch: async (
    sourcePaths: string[],
    outputFormat: ImageFormat,
    quality: QualityLevel,
    settings: AppSettings,
    onProgress?: (completed: number, total: number) => void,
  ) => {
    if (!nativeModule) {
      throw new Error(`Image conversion is unavailable on ${Platform.OS} without a native encoder.`);
    }

    const profile = getCompressionProfile(quality, outputFormat);
    const response = await nativeModule.convertBatch(
      sourcePaths,
      outputFormat,
      profile.initialQuality,
      {
        preserveMetadata: settings.preserveMetadata,
        minimumQuality: profile.minimumQuality,
        targetOutputRatio: profile.targetOutputRatio,
      },
    );
    response.outputPaths.forEach((_, index) => onProgress?.(index + 1, sourcePaths.length));
    return response;
  },

  cancelConversion: async (conversionId: string) => {
    if (nativeModule) {
      await nativeModule.cancelConversion(conversionId);
    }
  },
};
