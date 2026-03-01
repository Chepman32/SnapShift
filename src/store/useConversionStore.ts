import { create } from 'zustand';
import type {
  ConversionProgress,
  ConversionResult,
  FormatConversion,
  SelectedImage,
} from '../types/image';
import { CONVERSIONS } from '../utils/formats';

interface ConversionState {
  selectedConversion: FormatConversion;
  selectedImages: SelectedImage[];
  isConverting: boolean;
  progress?: ConversionProgress;
  result?: ConversionResult;
  batchMode: boolean;
  currentImageId?: string;

  setConversion: (id: string) => void;
  addImages: (images: SelectedImage[]) => void;
  removeImage: (id: string) => void;
  clearImages: () => void;
  toggleImageSelection: (id: string) => void;
  selectAll: () => void;
  deselectAll: () => void;
  setBatchMode: (enabled: boolean) => void;

  startConversion: () => void;
  updateProgress: (progress: ConversionProgress) => void;
  setCurrentImage: (imageId: string) => void;
  setResult: (result: ConversionResult) => void;
  clearResult: () => void;
}

const defaultConversion = CONVERSIONS[0];

export const useConversionStore = create<ConversionState>(set => ({
  selectedConversion: defaultConversion,
  selectedImages: [],
  isConverting: false,
  progress: undefined,
  result: undefined,
  batchMode: false,
  currentImageId: undefined,

  setConversion: conversionId => {
    const found = CONVERSIONS.find(item => item.id === conversionId);
    if (!found) {
      return;
    }

    set({ selectedConversion: found });
  },

  addImages: images => {
    set(state => {
      const existing = new Set(state.selectedImages.map(item => item.uri));
      const deduped = images.filter(item => !existing.has(item.uri));
      return {
        selectedImages: [...state.selectedImages, ...deduped],
      };
    });
  },

  removeImage: imageId => {
    set(state => ({
      selectedImages: state.selectedImages.filter(item => item.id !== imageId),
    }));
  },

  clearImages: () => {
    set({ selectedImages: [] });
  },

  toggleImageSelection: imageId => {
    set(state => ({
      selectedImages: state.selectedImages.map(item =>
        item.id === imageId
          ? {
              ...item,
              selected: !item.selected,
            }
          : item,
      ),
    }));
  },

  selectAll: () => {
    set(state => ({
      selectedImages: state.selectedImages.map(item => ({
        ...item,
        selected: true,
      })),
    }));
  },

  deselectAll: () => {
    set(state => ({
      selectedImages: state.selectedImages.map(item => ({
        ...item,
        selected: false,
      })),
    }));
  },

  setBatchMode: enabled => {
    set(state => ({
      batchMode: enabled,
      selectedImages: state.selectedImages.map(item => ({
        ...item,
        selected: enabled ? Boolean(item.selected) : false,
      })),
    }));
  },

  startConversion: () => {
    set({
      isConverting: true,
      progress: undefined,
      result: undefined,
    });
  },

  updateProgress: progress => {
    set({ progress });
  },

  setCurrentImage: imageId => {
    set({ currentImageId: imageId });
  },

  setResult: result => {
    set({
      isConverting: false,
      progress: undefined,
      result,
      currentImageId: undefined,
    });
  },

  clearResult: () => {
    set({
      result: undefined,
      progress: undefined,
      isConverting: false,
      currentImageId: undefined,
    });
  },
}));
