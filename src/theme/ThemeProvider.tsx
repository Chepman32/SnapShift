import React, { useEffect } from 'react';
import { Appearance } from 'react-native';
import { useSettingsStore } from '../store/useSettingsStore';

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const preference = useSettingsStore(
    state => state.settings?.theme ?? 'system',
  );

  useEffect(() => {
    Appearance.setColorScheme(
      preference === 'system' ? 'unspecified' : preference,
    );
    return () => Appearance.setColorScheme('unspecified');
  }, [preference]);

  return <>{children}</>;
};
