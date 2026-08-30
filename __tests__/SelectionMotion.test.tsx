import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { FormatCard } from '../src/components/conversion/FormatCard';
import { ImageGridCard } from '../src/components/conversion/ImageGridCard';
import type { SelectedImage } from '../src/types/image';

const mockWithSpring = jest.fn((value: number, _config?: object) => value);
const mockWithTiming = jest.fn((value: number, _config?: object) => value);

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const builder = () => {
    const animation = {
      damping: () => animation,
      duration: () => animation,
      reduceMotion: () => animation,
      springify: () => animation,
      stiffness: () => animation,
    };
    return animation;
  };

  return {
    __esModule: true,
    default: { View },
    FadeIn: builder(),
    FadeOut: builder(),
    LinearTransition: builder(),
    ReduceMotion: { System: 'system' },
    ZoomIn: builder(),
    ZoomOut: builder(),
    interpolate: (_value: number, _input: number[], output: number[]) =>
      output[0],
    interpolateColor: (_value: number, _input: number[], output: string[]) =>
      output[0],
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withSpring: (value: number, config: object) =>
      mockWithSpring(value, config),
    withTiming: (value: number, config: object) =>
      mockWithTiming(value, config),
  };
});

jest.mock('../src/components/common/PressableScale', () => {
  const ReactModule = require('react');
  const { Pressable } = require('react-native');

  return {
    PressableScale: ({
      children,
      containerStyle,
      ...props
    }: {
      children?: React.ReactNode;
      containerStyle?: object;
      style?: object;
    }) =>
      ReactModule.createElement(
        Pressable,
        { ...props, style: [containerStyle, props.style] },
        children,
      ),
  };
});

const image: SelectedImage = {
  id: 'image-1',
  uri: 'file:///image.jpg',
  sourceUri: 'file:///image.jpg',
  fileName: 'image.jpg',
  format: 'jpeg',
  size: 1_024,
  width: 1_200,
  height: 800,
};

describe('selection motion', () => {
  beforeEach(() => {
    mockWithSpring.mockClear();
    mockWithTiming.mockClear();
  });

  it('settles format selection with quiet timing', () => {
    let renderer: TestRenderer.ReactTestRenderer;

    act(() => {
      renderer = TestRenderer.create(
        <FormatCard
          conversion={{ id: 'compatible-jpeg', source: 'jpeg', target: 'jpeg' }}
          selected={false}
          onPress={jest.fn()}
        />,
      );
    });
    mockWithTiming.mockClear();

    act(() => {
      renderer!.update(
        <FormatCard
          conversion={{ id: 'compatible-jpeg', source: 'jpeg', target: 'jpeg' }}
          selected
          onPress={jest.fn()}
        />,
      );
    });

    expect(mockWithTiming).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        duration: 160,
        reduceMotion: 'system',
      }),
    );
  });

  it('springs image cards and their checkmark into batch selection', () => {
    let renderer: TestRenderer.ReactTestRenderer;
    const props = {
      image,
      onPress: jest.fn(),
      onLongPress: jest.fn(),
      onRemove: jest.fn(),
      selectable: true,
      onToggleSelect: jest.fn(),
    };

    act(() => {
      renderer = TestRenderer.create(
        <ImageGridCard {...props} selected={false} />,
      );
    });
    mockWithSpring.mockClear();

    act(() => {
      renderer!.update(<ImageGridCard {...props} selected />);
    });

    expect(mockWithSpring).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        damping: 20,
        stiffness: 320,
        reduceMotion: 'system',
      }),
    );
  });
});
