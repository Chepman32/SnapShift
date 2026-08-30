import React, { useEffect } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { applyAppearancePreference } from './nativeAppearance';

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const preference = useSettingsStore(
    state => state.settings?.theme ?? 'system',
  );

  useEffect(() => {
    applyAppearancePreference(preference);
  }, [preference]);

  return <>{children}</>;
};
