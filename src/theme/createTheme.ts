import type { ColorSchemeName } from 'react-native';
import type { AppSettings } from '../types/image';
import { colors as legacyColors, formatColors } from './colors';
import { spacing, radius } from './spacing';
import { typography } from './typography';
import { shadows } from './shadows';
import { spring, timing } from './animation';

export type ResolvedColorScheme = 'light' | 'dark';

const lightColors = {
  ...legacyColors,
  background: '#F7F7FC',
  surface: '#FBFBFE',
  surfaceRaised: '#FFFFFF',
  surfaceMuted: '#F0F1F8',
  textPrimary: '#171720',
  textSecondary: '#5E6070',
  border: '#E1E2EA',
  overlay: 'rgba(18, 18, 28, 0.48)',
};

const darkColors = {
  ...legacyColors,
  primary: '#9DA2FF',
  primaryDark: '#7C83F6',
  primaryLight: '#B7BAFF',
  primarySubtle: '#292A4A',
  success: '#55D6A5',
  successBackground: '#17372D',
  warning: '#F5BD58',
  warningBackground: '#403218',
  error: '#FF8585',
  errorBackground: '#431F25',
  info: '#7FB0FF',
  infoBackground: '#1B304F',
  gray950: '#F7F7FA',
  gray900: '#F0F0F5',
  gray800: '#DADAE3',
  gray700: '#C5C5D0',
  gray600: '#A9A9B6',
  gray500: '#8D8E9C',
  gray400: '#747583',
  gray300: '#555662',
  gray200: '#3B3C47',
  gray100: '#292A33',
  gray50: '#202128',
  white: '#24252D',
  black: '#F7F7FA',
  background: '#17181E',
  surface: '#202128',
  surfaceRaised: '#292A33',
  surfaceMuted: '#30313A',
  textPrimary: '#F3F3F7',
  textSecondary: '#B4B5C0',
  border: '#3B3C47',
  overlay: 'rgba(0, 0, 0, 0.68)',
  transparent: 'transparent',
};

export const resolveColorScheme = (
  preference: AppSettings['theme'],
  deviceScheme: ColorSchemeName | null | undefined,
): ResolvedColorScheme => {
  if (preference === 'system') {
    return deviceScheme === 'dark' ? 'dark' : 'light';
  }
  return preference;
};

export const createTheme = (scheme: ResolvedColorScheme) => ({
  colors: scheme === 'dark' ? darkColors : lightColors,
  formatColors,
  spacing,
  radius,
  typography,
  shadows,
  timing,
  spring,
  scheme,
  dark: scheme === 'dark',
});

export type AppTheme = ReturnType<typeof createTheme>;
