import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { PrimaryButton } from '../src/components/common/PrimaryButton';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const builder = () => {
    const animation = {
      damping: () => animation,
      duration: () => animation,
      mass: () => animation,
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
  };
});

jest.mock('../src/components/common/PressableScale', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');
  return {
    PressableScale: ({
      children,
      containerStyle,
    }: {
      children?: React.ReactNode;
      containerStyle?: object;
    }) =>
      ReactModule.createElement(
        View,
        { testID: 'primary-button-motion-container', containerStyle },
        children,
      ),
  };
});

describe('PrimaryButton', () => {
  it('stretches its animated wrapper so block CTAs do not shrink-wrap', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <PrimaryButton label="Continue" onPress={jest.fn()} />,
      );
    });

    const motionContainer = renderer!.root.findByProps({
      testID: 'primary-button-motion-container',
    });

    expect(
      StyleSheet.flatten(motionContainer.props.containerStyle).alignSelf,
    ).toBe('stretch');
  });
});
