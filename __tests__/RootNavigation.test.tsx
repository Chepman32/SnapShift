import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { PressableScale } from '../src/components/common/PressableScale';
import { RootNavigation } from '../src/navigation/RootNavigation';

const mockWithSpring = jest.fn((value: number, _config?: object) => value);
const mockWithTiming = jest.fn((value: number, _config?: object) => value);

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('react-native-reanimated', () => {
  const ReactModule = require('react');
  const { Pressable } = require('react-native');
  const { View: NativeView } = require('react-native');

  return {
    __esModule: true,
    default: {
      View: NativeView,
      createAnimatedComponent: () =>
        ReactModule.forwardRef((props: object, ref: unknown) =>
          ReactModule.createElement(Pressable, { ...props, ref }),
        ),
    },
    Easing: { cubic: 'cubic', out: (easing: unknown) => easing },
    interpolate: (value: number, input: number[], output: number[]) => {
      if (value <= input[0]) {
        return output[0];
      }
      for (let index = 1; index < input.length; index += 1) {
        if (value <= input[index]) {
          const progress =
            (value - input[index - 1]) / (input[index] - input[index - 1]);
          return (
            output[index - 1] + progress * (output[index] - output[index - 1])
          );
        }
      }
      return output[output.length - 1];
    },
    Extrapolation: { CLAMP: 'clamp' },
    ReduceMotion: { System: 'system' },
    runOnJS: (callback: (...args: unknown[]) => unknown) => callback,
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withSpring: (value: number, config: object) =>
      mockWithSpring(value, config),
    withTiming: (value: number, config: object) =>
      mockWithTiming(value, config),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('react-native-gesture-handler', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  const pan = {
    activeOffsetX: (_offset: unknown) => pan,
    failOffsetY: (_offset: unknown) => pan,
    onBegin: () => pan,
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

  return {
    HomeScreen: () =>
      ReactModule.createElement(NativeView, { testID: 'home-screen' }),
  };
});

jest.mock('../src/screens/HistoryScreen/HistoryScreen', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  return {
    HistoryScreen: () =>
      ReactModule.createElement(NativeView, { testID: 'history-screen' }),
  };
});

jest.mock('../src/screens/SettingsScreen/SettingsScreen', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  return {
    SettingsScreen: () =>
      ReactModule.createElement(NativeView, { testID: 'settings-screen' }),
  };
});

describe('RootNavigation', () => {
  const testI18n = i18next.createInstance();

  beforeAll(async () => {
    await testI18n.use(initReactI18next).init({
      lng: 'en',
      fallbackLng: 'en',
      resources: {
        en: {
          common: {
            tabs: {
              home: 'Reduce',
              history: 'Batches',
              settings: 'Settings',
            },
          },
        },
      },
    });
  });

  beforeEach(() => {
    mockWithSpring.mockClear();
    mockWithTiming.mockClear();
  });

  it.each(['Reduce', 'Batches', 'Settings'])(
    '%s tab fills its equal-width container',
    label => {
      let renderer: TestRenderer.ReactTestRenderer | undefined;

      act(() => {
        renderer = TestRenderer.create(
          <I18nextProvider i18n={testI18n}>
            <RootNavigation />
          </I18nextProvider>,
        );
      });

      if (!renderer) {
        throw new Error('Expected root navigation to render');
      }

      const tabLayers = renderer.root.findAll(
        node =>
          node.props.accessibilityRole === 'tab' &&
          node.props.accessibilityLabel === label,
      );

      expect(
        tabLayers.some(
          tab => StyleSheet.flatten(tab.parent?.props.style)?.flex === 1,
        ),
      ).toBe(true);
    },
  );

  it('springs the page and indicator together when a tab is selected', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <RootNavigation />
        </I18nextProvider>,
      );
    });

    if (!renderer) {
      throw new Error('Expected root navigation to render');
    }

    const batchesTab = renderer.root
      .findAllByType(PressableScale)
      .find(node => node.props.accessibilityLabel === 'Batches');

    if (!batchesTab) {
      throw new Error('Expected the batches tab to be pressable');
    }

    mockWithSpring.mockClear();

    act(() => batchesTab.props.onPress());

    expect(mockWithSpring).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        damping: 23,
        stiffness: 240,
        velocity: 0,
      }),
    );
    expect(mockWithTiming).not.toHaveBeenCalled();
  });

  it('clips the animated page rail so adjacent tabs cannot peek at rest', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <RootNavigation />
        </I18nextProvider>,
      );
    });

    const viewport = renderer!.root.findByProps({ testID: 'tab-viewport' });
    expect(StyleSheet.flatten(viewport.props.style).overflow).toBe('hidden');
  });

  it('sizes every animated page from the measured viewport width', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <RootNavigation />
        </I18nextProvider>,
      );
    });

    const viewport = renderer!.root.findByProps({ testID: 'tab-viewport' });

    act(() => {
      viewport.props.onLayout({ nativeEvent: { layout: { width: 321 } } });
    });

    const rail = renderer!.root.findByProps({ testID: 'tab-page-rail' });
    expect(StyleSheet.flatten(rail.props.style).width).toBe(963);
  });

  it('stages inactive scenes outward so parallax cannot leak at rest', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <RootNavigation />
        </I18nextProvider>,
      );
    });

    const nextScene = renderer!.root.findByProps({ testID: 'tab-scene-1' });
    const transform = StyleSheet.flatten(nextScene.props.style)
      .transform as Array<Record<string, number>>;

    expect(transform.find(item => 'translateX' in item)?.translateX).toBe(18);
  });
});
