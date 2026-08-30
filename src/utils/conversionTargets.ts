import type { ConversionFailure, SelectedImage } from '../types/image';

export const getConversionTargets = (
  images: SelectedImage[],
  selectionMode: boolean,
): SelectedImage[] =>
  selectionMode ? images.filter(image => image.selected) : images;

export const getRetryTargets = (
  images: SelectedImage[],
  failures: ConversionFailure[],
): SelectedImage[] => {
  const failedSourceIds = new Set(failures.map(failure => failure.sourceId));
  return images.filter(image => failedSourceIds.has(image.id));
};
