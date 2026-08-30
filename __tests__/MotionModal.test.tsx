import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { MotionModal } from '../src/components/common/MotionModal';

const mockWithSpring = jest.fn((value: number, _config?: object) => value);
const mockWithTiming = jest.fn(
  (value: number, _config: object, callback?: (finished: boolean) => void) => {
    callback?.(true);
    return value;
  },
);

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: { View },
    cancelAnimation: jest.fn(),
    Extrapolation: { CLAMP: 'clamp' },
    interpolate: (value: number, input: number[], output: number[]) =>
      value <= input[0] ? output[0] : output[output.length - 1],
    ReduceMotion: { System: 'system' },
    runOnJS: (callback: (...args: unknown[]) => unknown) => callback,
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withSpring: (value: number, config: object) =>
      mockWithSpring(value, config),
    withTiming: (
      value: number,
      config: object,
      callback?: (finished: boolean) => void,
    ) => mockWithTiming(value, config, callback),
  };
});

jest.mock('react-native-gesture-handler', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  const pan = {
    enabled: () => pan,
    activeOffsetY: () => pan,
    failOffsetX: () => pan,
    onUpdate: () => pan,
    onEnd: () => pan,
  };

  return {
    Gesture: { Pan: () => pan },
    GestureDetector: ({ children }: { children?: React.ReactNode }) =>
      ReactModule.createElement(View, null, children),
  };
});

describe('MotionModal', () => {
  beforeEach(() => {
    mockWithSpring.mockClear();
    mockWithTiming.mockClear();
  });

  it('opens with the modal spring and delegates backdrop dismissal', () => {
    const onRequestClose = jest.fn();
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <MotionModal
          visible
          dismissOnBackdrop
          onRequestClose={onRequestClose}
          overlayTestID="motion-overlay"
          contentTestID="motion-content"
        >
          <Text>Animated content</Text>
        </MotionModal>,
      );
    });

    if (!renderer) {
      throw new Error('Expected motion modal to render');
    }

    expect(mockWithSpring).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        damping: 21,
        stiffness: 210,
        reduceMotion: 'system',
      }),
    );
    expect(
      renderer.root.findByProps({ testID: 'motion-content' }),
    ).toBeTruthy();

    act(() =>
      renderer!.root.findByProps({ testID: 'motion-overlay' }).props.onPress(),
    );
    expect(onRequestClose).toHaveBeenCalledTimes(1);
  });

  it('does not mount native modal content while initially hidden', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <MotionModal visible={false}>
          <Text>Hidden content</Text>
        </MotionModal>,
      );
    });

    expect(renderer?.toJSON()).toBeNull();
  });
});
