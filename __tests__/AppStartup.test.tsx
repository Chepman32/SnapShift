import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { App } from '../src/App';

const mockReadOnboardingState = jest.fn(() => ({
  completed: true,
  currentStep: 0,
  quality: 'high' as const,
}));
const mockCompleteOnboarding = jest.fn((answers: object) => ({
  ...answers,
  completed: true,
  currentStep: 3,
  completedAt: '2026-08-30T00:00:00.000Z',
}));
const mockSaveOnboardingProgress = jest.fn();
const mockUpdateSettings = jest.fn();
const mockRequestNotificationPermission = jest.fn();

jest.mock('../src/hooks/useAppBootstrap', () => ({
  useAppBootstrap: () => true,
}));

jest.mock('../src/hooks/useInactivityReminders', () => ({
  useInactivityReminders: jest.fn(),
}));

jest.mock('../src/services/notifications/notificationService', () => ({
  notificationService: {
    requestPermission: () => mockRequestNotificationPermission(),
  },
}));

jest.mock('../src/services/storage/onboardingStorage', () => ({
  readOnboardingState: () => mockReadOnboardingState(),
  completeOnboarding: (answers: object) => mockCompleteOnboarding(answers),
  saveOnboardingProgress: (answers: object) =>
    mockSaveOnboardingProgress(answers),
}));

jest.mock('../src/store/useSettingsStore', () => ({
  useSettingsStore: (selector: (state: object) => unknown) =>
    selector({ updateSettings: mockUpdateSettings }),
}));

jest.mock('../src/screens/OnboardingScreen/OnboardingFlow', () => {
  const ReactModule = require('react');
  const { Pressable, Text } = require('react-native');

  return {
    OnboardingFlow: ({
      onComplete,
    }: {
      onComplete: (answers: { goal: 'storage'; quality: 'medium' }) => void;
    }) =>
      ReactModule.createElement(
        Pressable,
        {
          testID: 'onboarding-flow',
          onPress: () => onComplete({ goal: 'storage', quality: 'medium' }),
        },
        ReactModule.createElement(Text, null, 'Onboarding'),
      ),
  };
});

jest.mock('../src/navigation/RootNavigation', () => {
  const ReactModule = require('react');
  const { Text } = require('react-native');

  return {
    RootNavigation: () =>
      ReactModule.createElement(
        Text,
        { testID: 'root-navigation' },
        'Home ready',
      ),
  };
});

jest.mock('../src/screens/SplashScreen/SplashScreen', () => {
  const ReactModule = require('react');
  const { Text } = require('react-native');

  return {
    SplashScreen: () =>
      ReactModule.createElement(
        Text,
        { testID: 'splash-screen' },
        'Splash overlay',
      ),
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
  beforeEach(() => {
    mockReadOnboardingState.mockReturnValue({
      completed: true,
      currentStep: 0,
      quality: 'high',
    });
    mockCompleteOnboarding.mockClear();
    mockSaveOnboardingProgress.mockClear();
    mockUpdateSettings.mockClear();
    mockRequestNotificationPermission.mockReset();
    mockRequestNotificationPermission.mockResolvedValue(true);
  });

  it('shows navigation without mounting an opaque splash overlay once bootstrap completes', async () => {
    let tree: TestRenderer.ReactTestRenderer;

    await act(() => {
      tree = TestRenderer.create(<App />);
    });

    expect(tree!.root.findByProps({ testID: 'root-navigation' })).toBeTruthy();
    expect(tree!.root.findAllByProps({ testID: 'splash-screen' })).toHaveLength(
      0,
    );
  });

  it('shows onboarding instead of navigation on a fresh install', async () => {
    mockReadOnboardingState.mockReturnValue({
      completed: false,
      currentStep: 0,
      quality: 'high',
    });
    let tree: TestRenderer.ReactTestRenderer;

    await act(() => {
      tree = TestRenderer.create(<App />);
    });

    expect(tree!.root.findByProps({ testID: 'onboarding-flow' })).toBeTruthy();
    expect(
      tree!.root.findAllByProps({ testID: 'root-navigation' }),
    ).toHaveLength(0);
  });

  it('persists the chosen quality and opens the app when onboarding finishes', async () => {
    mockReadOnboardingState.mockReturnValue({
      completed: false,
      currentStep: 0,
      quality: 'high',
    });
    let tree: TestRenderer.ReactTestRenderer;

    await act(() => {
      tree = TestRenderer.create(<App />);
    });

    act(() =>
      tree!.root.findByProps({ testID: 'onboarding-flow' }).props.onPress(),
    );

    expect(mockCompleteOnboarding).toHaveBeenCalledWith({
      goal: 'storage',
      quality: 'medium',
    });
    expect(mockUpdateSettings).toHaveBeenCalledWith({ quality: 'medium' });
    expect(tree!.root.findByProps({ testID: 'root-navigation' })).toBeTruthy();
  });
});
