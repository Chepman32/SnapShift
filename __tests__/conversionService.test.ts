jest.mock('react-native-fs', () => ({
  __esModule: true,
  default: {
    stat: jest.fn(),
    exists: jest.fn(),
    getFSInfo: jest.fn(),
  },
}));

jest.mock('@react-native-camera-roll/camera-roll', () => ({
  CameraRoll: {
    saveAsset: jest.fn(),
  },
}));

jest.mock('../src/native-modules/RNImageConverter', () => ({
  RNImageConverter: {
    convertImage: jest.fn(),
    getImageMetadata: jest.fn(),
  },
}));

import RNFS from 'react-native-fs';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { RNImageConverter } from '../src/native-modules/RNImageConverter';
import { conversionService } from '../src/services/conversion/conversionService';
import type {
  AppSettings,
  FormatConversion,
  SelectedImage,
} from '../src/types/image';

const mockStat = RNFS.stat as jest.Mock;
const mockExists = RNFS.exists as jest.Mock;
const mockGetFSInfo = RNFS.getFSInfo as jest.Mock;
const mockSaveAsset = CameraRoll.saveAsset as jest.Mock;
const mockConvertImage = RNImageConverter.convertImage as jest.Mock;
const mockGetImageMetadata = RNImageConverter.getImageMetadata as jest.Mock;

const sourceImage: SelectedImage = {
  id: 'image-1',
  uri: 'file:///tmp/source.jpg',
  sourceUri: 'file:///tmp/source.jpg',
  fileName: 'source.jpg',
  format: 'jpeg',
  size: 0,
  width: 100,
  height: 100,
};

const conversion: FormatConversion = {
  id: 'compact-webp',
  source: 'jpeg',
  target: 'webp',
};

const settings: AppSettings = {
  quality: 'high',
  preserveMetadata: true,
  autoSaveToPhotos: false,
  fileNamingPattern: 'suffix',
  customPattern: '{name}_{ts}',
  hapticsEnabled: true,
  soundEnabled: true,
  theme: 'system',
  language: 'system',
  analyticsEnabled: true,
};

describe('conversionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses the source file size when image-picker metadata omits it', async () => {
    mockConvertImage.mockResolvedValue({
      outputPath: '/tmp/reduced.webp',
      metadata: {},
    });
    mockStat.mockImplementation(async (path: string) => ({
      size: path.endsWith('source.jpg') ? '1000' : '800',
    }));

    const result = await conversionService.convertImages(
      [
        {
          id: 'image-1',
          uri: 'file:///tmp/source.jpg',
          sourceUri: 'file:///tmp/source.jpg',
          fileName: 'source.jpg',
          format: 'jpeg',
          size: 0,
          width: 100,
          height: 100,
        },
      ],
      { id: 'compact-webp', source: 'jpeg', target: 'webp' },
      {
        quality: 'high',
        preserveMetadata: true,
        autoSaveToPhotos: false,
        fileNamingPattern: 'suffix',
        customPattern: '{name}_{ts}',
        hapticsEnabled: true,
        soundEnabled: true,
        theme: 'system',
        language: 'system',
        analyticsEnabled: true,
      },
      undefined,
      undefined,
      { saveToPhotos: false },
    );

    expect(result).toMatchObject({
      successful: [{ originalSize: 1000, outputSize: 800 }],
      failed: [],
    });
  });

  it('uses native metadata for a content URI whose file size cannot be statted', async () => {
    mockStat.mockImplementation(async (path: string) => {
      if (path.startsWith('content://')) {
        throw new Error('Content URI is not a filesystem path');
      }

      return { size: '800' };
    });
    mockGetImageMetadata.mockResolvedValue({ size: 1000 });
    mockConvertImage.mockResolvedValue({
      outputPath: '/tmp/reduced.webp',
      metadata: {},
    });

    const result = await conversionService.convertImages(
      [
        {
          id: 'image-1',
          uri: 'content://media/external/images/1',
          sourceUri: 'content://media/external/images/1',
          fileName: 'source.jpg',
          format: 'jpeg',
          size: 0,
          width: 100,
          height: 100,
        },
      ],
      { id: 'compact-webp', source: 'jpeg', target: 'webp' },
      {
        quality: 'high',
        preserveMetadata: true,
        autoSaveToPhotos: false,
        fileNamingPattern: 'suffix',
        customPattern: '{name}_{ts}',
        hapticsEnabled: true,
        soundEnabled: true,
        theme: 'system',
        language: 'system',
        analyticsEnabled: true,
      },
      undefined,
      undefined,
      { saveToPhotos: false },
    );

    expect(result.successful[0]?.originalSize).toBe(1000);
  });

  it('rejects an empty conversion selection', async () => {
    await expect(conversionService.validateSelection([])).rejects.toThrow(
      'No images selected',
    );
  });

  it('rejects unreadable file paths', async () => {
    mockExists.mockResolvedValue(false);

    await expect(
      conversionService.validateSelection([sourceImage]),
    ).rejects.toThrow('Unreadable files: source.jpg');
  });

  it('leaves content URI validation to the native encoder', async () => {
    await conversionService.validateSelection([
      {
        ...sourceImage,
        uri: 'content://media/external/images/1',
        sourceUri: 'content://media/external/images/1',
      },
    ]);

    expect(mockExists).not.toHaveBeenCalled();
  });

  it('adds storage headroom to the selected image sizes', () => {
    expect(
      conversionService.estimateRequiredStorage([
        { ...sourceImage, size: 1000 },
      ]),
    ).toBe(1150);
  });

  it('reports when enough storage is available', async () => {
    mockGetFSInfo.mockResolvedValue({ freeSpace: 1001 });

    await expect(conversionService.checkAvailableStorage(1000)).resolves.toBe(
      true,
    );
  });

  it('reports when storage is insufficient', async () => {
    mockGetFSInfo.mockResolvedValue({ freeSpace: 1000 });

    await expect(conversionService.checkAvailableStorage(1000)).resolves.toBe(
      false,
    );
  });

  it('honors cancellation before starting the next image', async () => {
    await expect(
      conversionService.convertImages(
        [sourceImage],
        conversion,
        settings,
        undefined,
        { aborted: true } as AbortSignal,
        { saveToPhotos: false },
      ),
    ).rejects.toMatchObject({ name: 'ConversionCancelledError' });
  });

  it('does not fail a completed conversion when photo-library saving is unavailable', async () => {
    mockSaveAsset.mockRejectedValue(new Error('Permission denied'));

    await expect(
      conversionService.saveToPhotoLibrary(['file:///tmp/reduced.webp']),
    ).resolves.toBeUndefined();
  });
});
