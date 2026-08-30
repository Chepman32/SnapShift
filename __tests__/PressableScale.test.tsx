import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { PressableScale } from '../src/components/common/PressableScale';

const mockWithTiming = jest.fn((value: number, _config?: object) => value);

jest.mock('react-native-reanimated', () => {
  const ReactLib = require('react');
  const { Pressable, View } = require('react-native');

  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: () =>
        ReactLib.forwardRef((props: object, ref: unknown) =>
          ReactLib.createElement(Pressable, { ...props, ref }),
        ),
    },
    interpolate: (_value: number, _input: number[], output: number[]) =>
      output[0],
    ReduceMotion: { System: 'system' },
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withTiming: (value: number, config: object) =>
      mockWithTiming(value, config),
  };
});

describe('PressableScale', () => {
  beforeEach(() => {
    mockWithTiming.mockClear();
  });

  it('keeps layout ownership on the animated pressable', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <PressableScale
          accessibilityLabel="Animated action"
          containerStyle={{ flex: 1 }}
          style={{ minHeight: 48 }}
        >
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

    const rendered = renderer.toJSON();
    expect(Array.isArray(rendered)).toBe(false);
    expect(
      rendered && !Array.isArray(rendered) ? rendered.props.accessibilityLabel : null,
    ).toBe('Animated action');
    expect(StyleSheet.flatten(pressable.props.style)).toEqual(
      expect.objectContaining({ flex: 1, minHeight: 48 }),
    );
  });

  it('uses quiet timing feedback for ordinary presses', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <PressableScale accessibilityLabel="Animated action">
          <></>
        </PressableScale>,
      );
    });

    const pressable = renderer!.root
      .findAllByProps({ accessibilityLabel: 'Animated action' })
      .find(node => typeof node.props.onPressIn === 'function')!;

    act(() => pressable.props.onPressIn({}));
    expect(mockWithTiming).toHaveBeenLastCalledWith(
      1,
      expect.objectContaining({ duration: 160, reduceMotion: 'system' }),
    );

    act(() => pressable.props.onPressOut({}));
    expect(mockWithTiming).toHaveBeenLastCalledWith(
      0,
      expect.objectContaining({ duration: 160, reduceMotion: 'system' }),
    );
  });
});
