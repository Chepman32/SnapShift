import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { App } from '../src/App';

jest.mock('../src/hooks/useAppBootstrap', () => ({
  useAppBootstrap: () => true,
}));

jest.mock('../src/navigation/RootNavigation', () => {
  const ReactModule = require('react');
  const { Text } = require('react-native');

  return {
    RootNavigation: () => ReactModule.createElement(Text, { testID: 'root-navigation' }, 'Home ready'),
  };
});

jest.mock('../src/screens/SplashScreen/SplashScreen', () => {
  const ReactModule = require('react');
  const { Text } = require('react-native');

  return {
    SplashScreen: () => ReactModule.createElement(Text, { testID: 'splash-screen' }, 'Splash overlay'),
  };
});

jest.mock('react-native-gesture-handler', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  return {
    GestureHandlerRootView: ({ children }: { children?: unknown }) =>
      ReactModule.createElement(View, null, children as never),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  return {
    SafeAreaProvider: ({ children }: { children?: unknown }) =>
      ReactModule.createElement(View, null, children as never),
  };
});

jest.mock('@gorhom/bottom-sheet', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  return {
    BottomSheetModalProvider: ({ children }: { children?: unknown }) =>
      ReactModule.createElement(View, null, children as never),
  };
});

jest.mock('react-i18next', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  return {
    I18nextProvider: ({ children }: { children?: unknown }) =>
      ReactModule.createElement(View, null, children as never),
  };
});

jest.mock('../src/locales/i18n', () => ({}));

describe('App startup', () => {
  it('shows navigation without mounting an opaque splash overlay once bootstrap completes', async () => {
    let tree: TestRenderer.ReactTestRenderer;

    await act(() => {
      tree = TestRenderer.create(<App />);
    });

    expect(tree!.root.findByProps({ testID: 'root-navigation' })).toBeTruthy();
    expect(tree!.root.findAllByProps({ testID: 'splash-screen' })).toHaveLength(0);
  });
});
