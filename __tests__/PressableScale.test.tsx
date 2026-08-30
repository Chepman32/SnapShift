import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { PressableScale } from '../src/components/common/PressableScale';

const mockWithSpring = jest.fn((value: number) => value);

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: { View },
    interpolate: (_value: number, _input: number[], output: number[]) => output[0],
    ReduceMotion: { System: 'system' },
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withSpring: (value: number, config: object) => mockWithSpring(value, config),
  };
});

describe('PressableScale', () => {
  beforeEach(() => {
    mockWithSpring.mockClear();
  });

  it('compresses quickly and releases with an opposing spring velocity', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <PressableScale accessibilityLabel="Animated action">
          <></>
        </PressableScale>,
      );
    });

    if (!renderer) {
      throw new Error('Expected pressable to render');
    }

    const pressable = renderer.root
      .findAllByProps({ accessibilityLabel: 'Animated action' })
      .find(node => typeof node.props.onPressIn === 'function');

    if (!pressable) {
      throw new Error('Expected the native pressable layer to render');
    }

    act(() => pressable.props.onPressIn({}));
    expect(mockWithSpring).toHaveBeenLastCalledWith(
      1,
      expect.objectContaining({ velocity: 3.2, reduceMotion: 'system' }),
    );

    act(() => pressable.props.onPressOut({}));
    expect(mockWithSpring).toHaveBeenLastCalledWith(
      0,
      expect.objectContaining({ velocity: -2.2, reduceMotion: 'system' }),
    );
  });
});
