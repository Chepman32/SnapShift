import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { RootNavigation } from '../src/navigation/RootNavigation';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('react-native-reanimated', () => {
  const { View: NativeView } = require('react-native');

  return {
    __esModule: true,
    default: { View: NativeView },
    Easing: { cubic: 'cubic', out: (easing: unknown) => easing },
    interpolate: (_value: number, _input: number[], output: number[]) => output[0],
    runOnJS: (callback: (...args: unknown[]) => unknown) => callback,
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withSpring: (value: number) => value,
    withTiming: (value: number) => value,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('react-native-gesture-handler', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  const pan = {
    activeOffsetX: () => pan,
    failOffsetY: () => pan,
    onUpdate: () => pan,
    onEnd: () => pan,
  };

  return {
    Gesture: { Pan: () => pan },
    GestureDetector: ({ children }: { children?: React.ReactNode }) =>
      ReactModule.createElement(NativeView, null, children),
  };
});

jest.mock('../src/screens/HomeScreen/HomeScreen', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  return { HomeScreen: () => ReactModule.createElement(NativeView, { testID: 'home-screen' }) };
});

jest.mock('../src/screens/HistoryScreen/HistoryScreen', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  return { HistoryScreen: () => ReactModule.createElement(NativeView, { testID: 'history-screen' }) };
});

jest.mock('../src/screens/SettingsScreen/SettingsScreen', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  return { SettingsScreen: () => ReactModule.createElement(NativeView, { testID: 'settings-screen' }) };
});

describe('RootNavigation', () => {
  it.each(['Reduce', 'Batches', 'Settings'])('%s tab fills its equal-width container', label => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(<RootNavigation />);
    });

    if (!renderer) {
      throw new Error('Expected root navigation to render');
    }

    const tabLayers = renderer.root.findAll(
      node => node.props.accessibilityRole === 'tab' && node.props.accessibilityLabel === label,
    );

    expect(
      tabLayers.some(tab => StyleSheet.flatten(tab.parent?.props.style)?.flex === 1),
    ).toBe(true);
  });
});
