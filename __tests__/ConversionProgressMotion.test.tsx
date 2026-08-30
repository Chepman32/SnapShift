import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ConversionProgressModal } from '../src/components/conversion/ConversionProgressModal';
import type { ConversionProgress } from '../src/types/image';

const mockWithSpring = jest.fn((value: number, _config?: object) => value);

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      `${key}${JSON.stringify(values ?? {})}`,
  }),
}));

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    ReduceMotion: { System: 'system' },
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withSpring: (value: number, config: object) =>
      mockWithSpring(value, config),
  };
});

jest.mock('../src/components/common/MotionModal', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');
  return {
    MotionModal: ({ children }: { children?: React.ReactNode }) =>
      ReactModule.createElement(View, null, children),
  };
});

jest.mock('../src/components/common/PrimaryButton', () => {
  const ReactModule = require('react');
  const { Pressable } = require('react-native');
  return {
    PrimaryButton: ({
      label,
      onPress,
    }: {
      label: string;
      onPress: () => void;
    }) =>
      ReactModule.createElement(Pressable, {
        accessibilityLabel: label,
        onPress,
      }),
  };
});

const progress = (percentage: number): ConversionProgress => ({
  conversionId: 'conversion-1',
  total: 10,
  completed: Math.floor(percentage / 10),
  failed: 0,
  currentIndex: 0,
  startedAt: 0,
  elapsedMs: 1_000,
  throughput: 2,
  percentage,
});

describe('ConversionProgressModal motion', () => {
  it('springs the progress bar toward each live percentage update', () => {
    let renderer: TestRenderer.ReactTestRenderer;

    act(() => {
      renderer = TestRenderer.create(
        <ConversionProgressModal
          visible
          progress={progress(12)}
          onCancel={jest.fn()}
        />,
      );
    });
    mockWithSpring.mockClear();

    act(() => {
      renderer!.update(
        <ConversionProgressModal
          visible
          progress={progress(68)}
          onCancel={jest.fn()}
        />,
      );
    });

    expect(mockWithSpring).toHaveBeenCalledWith(
      68,
      expect.objectContaining({
        damping: 24,
        stiffness: 180,
        reduceMotion: 'system',
      }),
    );
  });
});
