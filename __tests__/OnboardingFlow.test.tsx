import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { OnboardingFlow } from '../src/screens/OnboardingScreen/OnboardingFlow';
import { defaultOnboardingState } from '../src/onboarding/types';
import { theme } from '../src/theme';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: { View },
    Extrapolation: { CLAMP: 'clamp' },
    ReduceMotion: { System: 'system' },
    interpolate: (_value: number, _input: number[], output: number[]) =>
      output[0],
    interpolateColor: (_value: number, _input: number[], output: string[]) =>
      output[0],
    useAnimatedStyle: (factory: () => object) => factory(),
    useSharedValue: (value: number) => ({ value }),
    withSpring: (value: number) => value,
  };
});

jest.mock('../src/components/common/PrimaryButton', () => {
  const ReactModule = require('react');
  const { Pressable, Text } = require('react-native');

  return {
    PrimaryButton: ({
      label,
      onPress,
      disabled,
      style,
    }: {
      label: string;
      onPress: () => void;
      disabled?: boolean;
      style?: object;
    }) =>
      ReactModule.createElement(
        Pressable,
        { accessibilityLabel: label, disabled, onPress, style },
        ReactModule.createElement(Text, null, label),
      ),
  };
});

jest.mock('../src/components/common/PressableScale', () => {
  const ReactModule = require('react');
  const { Pressable } = require('react-native');

  return {
    PressableScale: ({ children, ...props }: { children?: React.ReactNode }) =>
      ReactModule.createElement(Pressable, props, children),
  };
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        'onboarding:welcome.cta': 'Make photos lighter',
        'onboarding:actions.skip': 'Skip setup',
        'onboarding:goal.options.storage.title': 'Free up phone space',
        'onboarding:goal.cta': 'Use this goal',
        'onboarding:quality.options.medium.title': 'A little of both',
        'onboarding:quality.cta': 'Keep this balance',
        'onboarding:ready.storage.title': 'Ready to make more room',
        'onboarding:ready.cta': 'Start reducing',
      }[key] ?? key),
  }),
}));

describe('OnboardingFlow', () => {
  it('renders unselected choices on an opaque bordered surface', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <OnboardingFlow
          initialState={defaultOnboardingState}
          onProgress={jest.fn()}
          onComplete={jest.fn()}
          onRequestNotificationPermission={jest.fn()}
        />,
      );
    });

    const unselectedChoice = renderer!.root.findByProps({
      accessibilityLabel: 'onboarding:goal.options.sharing.title',
    });
    const cardStyle = StyleSheet.flatten(unselectedChoice.parent!.props.style);

    expect(cardStyle.backgroundColor).toBe(theme.colors.surfaceRaised);
    expect(cardStyle.borderColor).toBe(theme.colors.border);
  });

  it('keeps flexible progress space so localized skip copy stays on-screen', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <OnboardingFlow
          initialState={defaultOnboardingState}
          onProgress={jest.fn()}
          onComplete={jest.fn()}
          onRequestNotificationPermission={jest.fn()}
        />,
      );
    });

    const progressTrack = renderer!.root.findByProps({
      testID: 'onboarding-progress-track',
    });
    const trackStyle = StyleSheet.flatten(progressTrack.props.style);

    expect(trackStyle.flex).toBe(1);
    expect(trackStyle.width).toBeUndefined();
  });

  it('collects one goal and one useful preference before finishing', async () => {
    const onComplete = jest.fn();
    const onProgress = jest.fn();
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <OnboardingFlow
          initialState={defaultOnboardingState}
          onProgress={onProgress}
          onComplete={onComplete}
          onRequestNotificationPermission={jest.fn()}
        />,
      );
    });

    if (!renderer) {
      throw new Error('Expected onboarding to render');
    }

    act(() =>
      renderer!.root
        .findByProps({ accessibilityLabel: 'Make photos lighter' })
        .props.onPress(),
    );
    act(() =>
      renderer!.root
        .findByProps({ accessibilityLabel: 'Free up phone space' })
        .props.onPress(),
    );
    act(() =>
      renderer!.root
        .findByProps({ accessibilityLabel: 'Use this goal' })
        .props.onPress(),
    );
    act(() =>
      renderer!.root
        .findByProps({ accessibilityLabel: 'A little of both' })
        .props.onPress(),
    );
    act(() =>
      renderer!.root
        .findByProps({ accessibilityLabel: 'Keep this balance' })
        .props.onPress(),
    );

    expect(
      renderer.root.findAllByProps({ children: 'Ready to make more room' }),
    ).not.toHaveLength(0);

    const startButton = renderer.root.findByProps({
      accessibilityLabel: 'Start reducing',
    });
    expect(StyleSheet.flatten(startButton.props.style).width).toBe('100%');

    await act(async () => startButton.props.onPress());

    expect(onComplete).toHaveBeenCalledWith({
      goal: 'storage',
      quality: 'medium',
    });
    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        currentStep: 2,
        goal: 'storage',
        quality: 'medium',
      }),
    );
  });

  it('offers a respectful one-tap skip with safe defaults', async () => {
    const onComplete = jest.fn();
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <OnboardingFlow
          initialState={defaultOnboardingState}
          onProgress={jest.fn()}
          onComplete={onComplete}
          onRequestNotificationPermission={jest.fn()}
        />,
      );
    });

    await act(async () => {
      await renderer!.root
        .findByProps({ accessibilityLabel: 'Skip setup' })
        .props.onPress();
    });

    expect(onComplete).toHaveBeenCalledWith({
      goal: 'general',
      quality: 'high',
    });
  });

  it('requests notification permission from the final slide before completing', async () => {
    const events: string[] = [];
    const onRequestNotificationPermission = jest.fn(async () => {
      events.push('permission');
      return true;
    });
    const onComplete = jest.fn(() => events.push('complete'));
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <OnboardingFlow
          initialState={{
            ...defaultOnboardingState,
            currentStep: 3,
            goal: 'storage',
          }}
          onProgress={jest.fn()}
          onComplete={onComplete}
          onRequestNotificationPermission={onRequestNotificationPermission}
        />,
      );
    });

    await act(async () => {
      await renderer!.root
        .findByProps({ accessibilityLabel: 'Start reducing' })
        .props.onPress();
    });

    expect(onRequestNotificationPermission).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith({
      goal: 'storage',
      quality: 'high',
    });
    expect(events).toEqual(['permission', 'complete']);
  });
});
