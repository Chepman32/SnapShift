import { Appearance, NativeModules, Platform } from 'react-native';
import type { AppSettings } from '../types/image';

interface SnapShiftAppearanceModule {
  setColorScheme: (preference: AppSettings['theme']) => void;
}

const androidAppearance = NativeModules
  .SnapShiftAppearance as SnapShiftAppearanceModule | undefined;

export const applyAppearancePreferenceForPlatform = (
  preference: AppSettings['theme'],
  platform: string,
  nativeAppearance: SnapShiftAppearanceModule | undefined,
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
