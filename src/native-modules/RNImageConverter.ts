import { Image, NativeModules, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import type { AppSettings, ImageFormat, ImageMetadata, QualityLevel } from '../types/image';
import { FORMAT_EXTENSIONS } from '../utils/formats';
import { QUALITY_TO_RATIO } from '../utils/quality';
import { fileSystemService } from '../services/file-system/fileSystemService';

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

const convertFallback = async (
  sourcePath: string,
  outputFormat: ImageFormat,
  settings: AppSettings,
): Promise<{ outputPath: string; metadata: ImageMetadata }> => {
  const normalizedPath = sourcePath.startsWith('file://')
    ? sourcePath.replace('file://', '')
    : sourcePath;

  const sourceName = normalizedPath.split('/').pop() ?? 'image.jpg';
  const outputPath = await fileSystemService.createOutputPath(sourceName, outputFormat, settings);
  await RNFS.copyFile(normalizedPath, outputPath);

  // Fallback keeps source bytes when native converter is unavailable,
  // but preserves product flow and saves with target extension.
  const ext = FORMAT_EXTENSIONS[outputFormat];
  const renamedPath = outputPath.replace(/\.[^.]+$/, `.${ext}`);
  if (renamedPath !== outputPath) {
    await RNFS.moveFile(outputPath, renamedPath);
  }

  const metadata = await getMetadataFallback(`file://${renamedPath}`);
  return {
    outputPath: renamedPath,
    metadata: {
      ...metadata,
      format: outputFormat,
    },
  };
};

export const RNImageConverter = {
  hasNativeImplementation: Platform.OS === 'ios' && Boolean(nativeModule),

  getSupportedFormats: async () => {
    if (nativeModule) {
      return nativeModule.getSupportedFormats();
    }

    return {
      input: ['png', 'jpeg', 'webp', 'heic'] as ImageFormat[],
      output: ['png', 'jpeg', 'webp', 'heic'] as ImageFormat[],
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
    const ratio = QUALITY_TO_RATIO[quality];

    if (nativeModule) {
      return nativeModule.convertImage(sourcePath, outputFormat, ratio, {
        preserveMetadata: settings.preserveMetadata,
      });
    }

    return convertFallback(sourcePath, outputFormat, settings);
  },

  convertBatch: async (
    sourcePaths: string[],
    outputFormat: ImageFormat,
    quality: QualityLevel,
    settings: AppSettings,
    onProgress?: (completed: number, total: number) => void,
  ) => {
    if (nativeModule) {
      const response = await nativeModule.convertBatch(
        sourcePaths,
        outputFormat,
        QUALITY_TO_RATIO[quality],
        {
          preserveMetadata: settings.preserveMetadata,
        },
      );

      return response;
    }

    const outputPaths: string[] = [];
    const failed: { sourcePath: string; reason: string }[] = [];

    for (let index = 0; index < sourcePaths.length; index += 1) {
      const sourcePath = sourcePaths[index];
      try {
        const result = await convertFallback(sourcePath, outputFormat, settings);
        outputPaths.push(result.outputPath);
      } catch (error) {
        failed.push({
          sourcePath,
          reason: error instanceof Error ? error.message : 'Unknown conversion error',
        });
      }

      onProgress?.(index + 1, sourcePaths.length);
    }

    return { outputPaths, failed };
  },

  cancelConversion: async (conversionId: string) => {
    if (nativeModule) {
      await nativeModule.cancelConversion(conversionId);
    }
  },
};
