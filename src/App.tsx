import React, { useCallback, useState } from 'react';
import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { I18nextProvider } from 'react-i18next';
import i18n from './locales/i18n';
import { RootNavigation } from './navigation/RootNavigation';
import { useAppBootstrap } from './hooks/useAppBootstrap';
import { OnboardingFlow } from './screens/OnboardingScreen/OnboardingFlow';
import {
  completeOnboarding,
  readOnboardingState,
  saveOnboardingProgress,
} from './services/storage/onboardingStorage';
import { useSettingsStore } from './store/useSettingsStore';
import { theme } from './theme';
import type { OnboardingAnswers, OnboardingState } from './onboarding/types';
import { ThemeProvider } from './theme/ThemeProvider';
import { createTheme } from './theme/createTheme';
import { useInactivityReminders } from './hooks/useInactivityReminders';
import { notificationService } from './services/notifications/notificationService';

const ThemedStatusBar: React.FC = () => {
  const scheme = useColorScheme();
  const resolvedTheme = createTheme(scheme === 'dark' ? 'dark' : 'light');
  return (
    <StatusBar
      barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
      backgroundColor={resolvedTheme.colors.surfaceRaised}
    />
  );
};

export const App: React.FC = () => {
  const bootstrapped = useAppBootstrap();
  const updateSettings = useSettingsStore(state => state.updateSettings);
  const [onboardingState, setOnboardingState] = useState(readOnboardingState);
  useInactivityReminders(bootstrapped && onboardingState.completed);

  const handleOnboardingProgress = useCallback(
    (progress: Partial<OnboardingState>) => {
      setOnboardingState(saveOnboardingProgress(progress));
    },
    [],
  );

  const handleOnboardingComplete = useCallback(
    (answers: OnboardingAnswers) => {
      const completedState = completeOnboarding(answers);
      updateSettings({ quality: answers.quality });
      setOnboardingState(completedState);
    },
    [updateSettings],
  );

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider>
            <BottomSheetModalProvider>
            <ThemedStatusBar />
            {bootstrapped ? (
              onboardingState.completed ? (
                <RootNavigation />
              ) : (
                <OnboardingFlow
                  initialState={onboardingState}
                  onProgress={handleOnboardingProgress}
                  onComplete={handleOnboardingComplete}
                  onRequestNotificationPermission={
                    notificationService.requestPermission
                  }
                />
              )
            ) : (
              <View style={styles.loading} />
            )}
            </BottomSheetModalProvider>
          </ThemeProvider>
        </I18nextProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});

export default App;
