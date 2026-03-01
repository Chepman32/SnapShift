import { colors, formatColors } from './colors';
import { spacing, radius } from './spacing';
import { typography } from './typography';
import { shadows } from './shadows';
import { spring, timing } from './animation';

export const theme = {
  colors,
  formatColors,
  spacing,
  radius,
  typography,
  shadows,
  timing,
  spring,
};

export type Theme = typeof theme;
