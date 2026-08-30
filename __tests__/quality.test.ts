import { getCompressionProfile } from '../src/utils/quality';
import type { ImageFormat, QualityLevel } from '../src/types/image';

describe('getCompressionProfile', () => {
  it.each<[QualityLevel, ImageFormat, number]>([
    ['high', 'jpeg', 0.5],
    ['medium', 'jpeg', 0.4],
    ['low', 'jpeg', 0.3],
    ['high', 'webp', 0.4],
    ['medium', 'webp', 0.3],
    ['low', 'webp', 0.3],
  ])('targets 50–70%% savings for %s %s output', (quality, format, targetOutputRatio) => {
    expect(getCompressionProfile(quality, format).targetOutputRatio).toBe(targetOutputRatio);
  });

  it('keeps Maximum quality conservative', () => {
    expect(getCompressionProfile('maximum', 'jpeg')).toEqual({
      initialQuality: 0.98,
      minimumQuality: 0.8,
      targetOutputRatio: 0.7,
    });
  });

  it('allows progressively stronger encoding for lower quality presets', () => {
    expect([
      getCompressionProfile('high', 'jpeg').minimumQuality,
      getCompressionProfile('medium', 'jpeg').minimumQuality,
      getCompressionProfile('low', 'jpeg').minimumQuality,
    ]).toEqual([0.5, 0.4, 0.3]);
  });
});
