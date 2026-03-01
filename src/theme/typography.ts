import { Platform } from 'react-native';

const sfPro = Platform.select({
  ios: 'SF Pro Text',
  default: 'System',
});

const sfProDisplay = Platform.select({
  ios: 'SF Pro Display',
  default: 'System',
});

const sfMono = Platform.select({
  ios: 'SF Mono',
  default: 'Menlo',
});

export const typography = {
  fontFamily: {
    primary: sfPro,
    display: sfProDisplay,
    mono: sfMono,
  },
  displayLarge: {
    fontFamily: sfProDisplay,
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700' as const,
  },
  displayMedium: {
    fontFamily: sfProDisplay,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700' as const,
  },
  headlineLarge: {
    fontFamily: sfPro,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600' as const,
  },
  headlineMedium: {
    fontFamily: sfPro,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '600' as const,
  },
  titleLarge: {
    fontFamily: sfPro,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '600' as const,
  },
  titleMedium: {
    fontFamily: sfPro,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  bodyLarge: {
    fontFamily: sfPro,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontFamily: sfPro,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  bodySmall: {
    fontFamily: sfPro,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
  },
  captionLarge: {
    fontFamily: sfPro,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  captionSmall: {
    fontFamily: sfPro,
    fontSize: 11,
    lineHeight: 13,
    fontWeight: '400' as const,
  },
};
