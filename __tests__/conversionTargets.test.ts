import type { ConversionFailure, SelectedImage } from '../src/types/image';
import {
  getConversionTargets,
  getRetryTargets,
} from '../src/utils/conversionTargets';

const image = (id: string, selected = false): SelectedImage => ({
  id,
  uri: `file:///${id}.jpg`,
  sourceUri: `file:///${id}.jpg`,
  fileName: `${id}.jpg`,
  format: 'jpeg',
  size: 100,
  width: 10,
  height: 10,
  selected,
});

describe('conversion target selection', () => {
  const images = [image('success', true), image('failed'), image('other', true)];

  it('uses the complete batch outside selection mode', () => {
    expect(getConversionTargets(images, false).map(item => item.id)).toEqual([
      'success',
      'failed',
      'other',
    ]);
  });

  it('uses only selected images in selection mode', () => {
    expect(getConversionTargets(images, true).map(item => item.id)).toEqual([
      'success',
      'other',
    ]);
  });

  it('retries only source images named by failures', () => {
    const failures: ConversionFailure[] = [
      { id: 'f-1', sourceId: 'failed', fileName: 'failed.jpg', reason: 'bad' },
    ];

    expect(getRetryTargets(images, failures).map(item => item.id)).toEqual([
      'failed',
    ]);
  });
});
