import { Appearance, NativeModules, Platform } from 'react-native';
import type { AppSettings } from '../types/image';

interface UzhimatorAppearanceModule {
  setColorScheme: (preference: AppSettings['theme']) => void;
}

const androidAppearance = NativeModules
  .UzhimatorAppearance as UzhimatorAppearanceModule | undefined;

export const applyAppearancePreferenceForPlatform = (
  preference: AppSettings['theme'],
  platform: string,
  nativeAppearance: UzhimatorAppearanceModule | undefined,
  setStandardColorScheme: typeof Appearance.setColorScheme,
): void => {
  if (platform === 'android' && nativeAppearance) {
    nativeAppearance.setColorScheme(preference);
    return;
  }

  setStandardColorScheme(
    preference === 'system' ? 'unspecified' : preference,
  );
};

export const applyAppearancePreference = (
  preference: AppSettings['theme'],
): void => {
  applyAppearancePreferenceForPlatform(
    preference,
    Platform.OS,
    androidAppearance,
    Appearance.setColorScheme,
  );
};
