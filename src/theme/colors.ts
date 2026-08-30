import {
  DynamicColorIOS,
  Platform,
  PlatformColor,
  type ColorValue,
} from 'react-native';
import type { ImageFormat } from '../types/image';

const adaptive = (
  resource: string,
  light: string,
  dark: string,
): ColorValue => {
  if (Platform.OS === 'ios') {
    return DynamicColorIOS({ light, dark });
  }
  if (Platform.OS === 'android') {
    return PlatformColor(`@color/${resource}`);
  }
  return light;
};

export const colors = {
  primary: '#6366F1',
  primaryDark: '#4F46E5',
  primaryLight: '#818CF8',
  primarySubtle: adaptive('snap_primary_subtle', '#EEF2FF', '#292A4A'),
  success: '#10B981',
  successBackground: adaptive('snap_success_background', '#D1FAE5', '#17372D'),
  warning: '#F59E0B',
  warningBackground: adaptive('snap_warning_background', '#FEF3C7', '#403218'),
  error: '#EF4444',
  errorBackground: adaptive('snap_error_background', '#FEE2E2', '#431F25'),
  info: '#3B82F6',
  infoBackground: adaptive('snap_info_background', '#DBEAFE', '#1B304F'),
  gray950: adaptive('snap_gray950', '#0A0A0A', '#F7F7FA'),
  gray900: adaptive('snap_gray900', '#171717', '#F0F0F5'),
  gray800: adaptive('snap_gray800', '#262626', '#DADAE3'),
  gray700: adaptive('snap_gray700', '#404040', '#C5C5D0'),
  gray600: adaptive('snap_gray600', '#525252', '#A9A9B6'),
  gray500: adaptive('snap_gray500', '#737373', '#8D8E9C'),
  gray400: adaptive('snap_gray400', '#A3A3A3', '#747583'),
  gray300: adaptive('snap_gray300', '#D4D4D4', '#555662'),
  gray200: adaptive('snap_gray200', '#E5E5E5', '#3B3C47'),
  gray100: adaptive('snap_gray100', '#F5F5F5', '#292A33'),
  gray50: adaptive('snap_gray50', '#FAFAFA', '#202128'),
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  background: adaptive('snap_background', '#F7F7FC', '#17181E'),
  surface: adaptive('snap_surface', '#FBFBFE', '#202128'),
  surfaceRaised: adaptive('snap_surface_raised', '#FFFFFF', '#292A33'),
  surfaceMuted: adaptive('snap_surface_muted', '#F0F1F8', '#30313A'),
  textPrimary: adaptive('snap_text_primary', '#171720', '#F3F3F7'),
  textSecondary: adaptive('snap_text_secondary', '#5E6070', '#B4B5C0'),
  border: adaptive('snap_border', '#E1E2EA', '#3B3C47'),
  overlay: adaptive('snap_overlay', '#7A7A82', '#000000'),
  modalBackdrop: 'rgba(0, 0, 0, 0.45)',
  viewerBackdrop: 'rgba(0, 0, 0, 0.85)',
  viewerBar: 'rgba(0, 0, 0, 0.8)',
  whiteSoft: 'rgba(255, 255, 255, 0.9)',
  whiteControl: 'rgba(255, 255, 255, 0.16)',
  whiteControlStrong: 'rgba(255, 255, 255, 0.2)',
  imageControl: 'rgba(0, 0, 0, 0.4)',
  thumbnailOverlay: 'rgba(23, 23, 23, 0.7)',
  deleteSubtle: 'rgba(239, 68, 68, 0.2)',
  previewSun: '#FDE68A',
  previewMountainBack: '#818CF8',
  previewMountainFront: '#4F46E5',
} as const;

export const formatColors: Record<ImageFormat, string> = {
  png: '#8B5CF6',
  jpeg: '#EC4899',
  webp: '#14B8A6',
  heic: '#F97316',
};
