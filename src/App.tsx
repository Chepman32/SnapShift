import React, { useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { I18nextProvider } from 'react-i18next';
import i18n from './locales/i18n';
import { RootNavigation } from './navigation/RootNavigation';
import { SplashScreen } from './screens/SplashScreen/SplashScreen';
import { useAppBootstrap } from './hooks/useAppBootstrap';
import { theme } from './theme';

export const App: React.FC = () => {
  const bootstrapped = useAppBootstrap();
  const [splashDone, setSplashDone] = useState(false);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <I18nextProvider i18n={i18n}>
          <BottomSheetModalProvider>
            <StatusBar barStyle="dark-content" backgroundColor={theme.colors.white} />
            {bootstrapped ? <RootNavigation /> : <View style={styles.loading} />}
            {bootstrapped && !splashDone ? <SplashScreen onFinish={() => setSplashDone(true)} /> : null}
          </BottomSheetModalProvider>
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
    backgroundColor: theme.colors.white,
  },
});

export default App;
