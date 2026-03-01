import RNFS from 'react-native-fs';
import type { ImageFormat, AppSettings } from '../../types/image';
import { FORMAT_EXTENSIONS } from '../../utils/formats';
import { id } from '../../utils/id';

const ROOT = `${RNFS.DocumentDirectoryPath}/SnapShift`;
const ORIGINALS_DIR = `${ROOT}/Originals`;
const CONVERTED_DIR = `${ROOT}/Converted`;
const THUMBNAILS_DIR = `${ROOT}/Thumbnails`;
const TEMP_DIR = `${ROOT}/Temp`;

const sanitizeName = (name: string): string => {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
};

const dateFolder = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const stripExtension = (fileName: string): string => {
  return fileName.replace(/\.[^.]+$/, '');
};

export const fileSystemService = {
  getRootPath: () => ROOT,
  getConvertedRootPath: () => CONVERTED_DIR,
  getThumbnailsRootPath: () => THUMBNAILS_DIR,
  getTempRootPath: () => TEMP_DIR,

  ensureAppDirectories: async () => {
    const folders = [ROOT, ORIGINALS_DIR, CONVERTED_DIR, THUMBNAILS_DIR, TEMP_DIR];
    await Promise.all(
      folders.map(async folder => {
        const exists = await RNFS.exists(folder);
        if (!exists) {
          await RNFS.mkdir(folder);
        }
      }),
    );
  },

  ensureDateFolder: async (root: string) => {
    const path = `${root}/${dateFolder()}`;
    const exists = await RNFS.exists(path);
    if (!exists) {
      await RNFS.mkdir(path);
    }
    return path;
  },

  createOutputPath: async (
    sourceName: string,
    targetFormat: ImageFormat,
    settings: AppSettings,
  ) => {
    await fileSystemService.ensureAppDirectories();
    const todayFolder = await fileSystemService.ensureDateFolder(CONVERTED_DIR);
    const baseName = stripExtension(sanitizeName(sourceName));
    const ext = FORMAT_EXTENSIONS[targetFormat];
    const timestamp = Date.now();

    let finalName = baseName;
    switch (settings.fileNamingPattern) {
      case 'suffix':
        finalName = `${baseName}_converted`;
        break;
      case 'timestamp':
        finalName = `${baseName}_${timestamp}`;
        break;
      case 'custom':
        if (settings.customPattern.trim().length > 0) {
          finalName = settings.customPattern
            .replace('{name}', baseName)
            .replace('{ts}', `${timestamp}`);
        }
        break;
      case 'keep-original':
      default:
        break;
    }

    let outputPath = `${todayFolder}/${finalName}.${ext}`;
    if (await RNFS.exists(outputPath)) {
      outputPath = `${todayFolder}/${finalName}_${id('dup')}.${ext}`;
    }

    return outputPath;
  },

  createThumbnailPath: async (sourceId: string) => {
    await fileSystemService.ensureAppDirectories();
    return `${THUMBNAILS_DIR}/${sourceId}.jpg`;
  },

  createTempPath: async (sourceName: string, targetFormat: ImageFormat) => {
    await fileSystemService.ensureAppDirectories();
    const safe = sanitizeName(stripExtension(sourceName));
    return `${TEMP_DIR}/${safe}_${Date.now()}.${FORMAT_EXTENSIONS[targetFormat]}`;
  },

  stat: async (path: string) => RNFS.stat(path),

  removeFileIfExists: async (path: string) => {
    if (await RNFS.exists(path)) {
      await RNFS.unlink(path);
    }
  },

  clearTempDirectory: async () => {
    const exists = await RNFS.exists(TEMP_DIR);
    if (!exists) {
      return;
    }

    const items = await RNFS.readDir(TEMP_DIR);
    await Promise.all(items.map(item => RNFS.unlink(item.path)));
  },

  clearThumbnailCache: async () => {
    const exists = await RNFS.exists(THUMBNAILS_DIR);
    if (!exists) {
      return;
    }

    const items = await RNFS.readDir(THUMBNAILS_DIR);
    await Promise.all(items.map(item => RNFS.unlink(item.path)));
  },

  getStorageUsage: async () => {
    await fileSystemService.ensureAppDirectories();
    const [originals, converted, thumbnails, temp] = await Promise.all([
      RNFS.readDir(ORIGINALS_DIR),
      RNFS.readDir(CONVERTED_DIR),
      RNFS.readDir(THUMBNAILS_DIR),
      RNFS.readDir(TEMP_DIR),
    ]);

    const sumSize = async (entries: RNFS.ReadDirItem[]) => {
      let total = 0;
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const nested = await RNFS.readDir(entry.path);
          total += await sumSize(nested);
        } else {
          total += Number(entry.size ?? 0);
        }
      }
      return total;
    };

    const [originalsSize, convertedSize, cacheSize, tempSize] = await Promise.all([
      sumSize(originals),
      sumSize(converted),
      sumSize(thumbnails),
      sumSize(temp),
    ]);

    return {
      originalsSize,
      convertedSize,
      cacheSize,
      tempSize,
      totalSize: originalsSize + convertedSize + cacheSize + tempSize,
    };
  },
};
