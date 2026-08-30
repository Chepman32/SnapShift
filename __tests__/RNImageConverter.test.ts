const mockNativeConvertImage = jest.fn();
const mockNativeConvertBatch = jest.fn();

jest.mock('react-native-fs', () => ({
  __esModule: true,
  default: { stat: jest.fn() },
}));

import type { AppSettings } from '../src/types/image';

let RNImageConverter: typeof import('../src/native-modules/RNImageConverter').RNImageConverter;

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

describe('RNImageConverter compression options', () => {
  beforeAll(() => {
    jest.resetModules();
    jest.doMock('react-native', () => ({
      Image: { getSize: jest.fn() },
      NativeModules: {
        RNImageConverter: {
          convertImage: mockNativeConvertImage,
          convertBatch: mockNativeConvertBatch,
          getImageMetadata: jest.fn(),
          cancelConversion: jest.fn(),
          getSupportedFormats: jest.fn(),
        },
      },
      Platform: { OS: 'android' },
    }));

    RNImageConverter =
      require('../src/native-modules/RNImageConverter').RNImageConverter;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockNativeConvertImage.mockResolvedValue({
      outputPath: '/tmp/output.jpg',
      metadata: {},
    });
    mockNativeConvertBatch.mockResolvedValue({ outputPaths: [], failed: [] });
  });

  it('passes the High JPEG savings target to the native encoder', async () => {
    await RNImageConverter.convertImage(
      '/tmp/source.jpg',
      'jpeg',
      'high',
      settings,
    );

    expect(mockNativeConvertImage).toHaveBeenCalledWith(
      '/tmp/source.jpg',
      'jpeg',
      0.9,
      {
        preserveMetadata: true,
        minimumQuality: 0.5,
        targetOutputRatio: 0.5,
      },
    );
  });

  it('passes the stronger WebP savings target to batch conversion', async () => {
    await RNImageConverter.convertBatch(
      ['/tmp/source.jpg'],
      'webp',
      'high',
      settings,
    );

    expect(mockNativeConvertBatch).toHaveBeenCalledWith(
      ['/tmp/source.jpg'],
      'webp',
      0.9,
      {
        preserveMetadata: true,
        minimumQuality: 0.5,
        targetOutputRatio: 0.4,
      },
    );
  });
});
