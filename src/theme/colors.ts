import type { ImageFormat } from '../types/image';

export const colors = {
  primary: '#6366F1',
  primaryDark: '#4F46E5',
  primaryLight: '#818CF8',
  primarySubtle: '#EEF2FF',
  success: '#10B981',
  successBackground: '#D1FAE5',
  warning: '#F59E0B',
  warningBackground: '#FEF3C7',
  error: '#EF4444',
  errorBackground: '#FEE2E2',
  info: '#3B82F6',
  infoBackground: '#DBEAFE',
  gray950: '#0A0A0A',
  gray900: '#171717',
  gray800: '#262626',
  gray700: '#404040',
  gray600: '#525252',
  gray500: '#737373',
  gray400: '#A3A3A3',
  gray300: '#D4D4D4',
  gray200: '#E5E5E5',
  gray100: '#F5F5F5',
  gray50: '#FAFAFA',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

export const formatColors: Record<ImageFormat, string> = {
  png: '#8B5CF6',
  jpeg: '#EC4899',
  webp: '#14B8A6',
  heic: '#F97316',
};
