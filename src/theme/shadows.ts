import { Platform } from 'react-native';

const elevation = (level: number, opacity: number, radius: number, offsetY: number) => {
  if (Platform.OS === 'android') {
    return {
      elevation: level,
    };
  }

  return {
    shadowColor: '#000000',
    shadowOpacity: opacity,
    shadowRadius: radius,
    shadowOffset: {
      width: 0,
      height: offsetY,
    },
  };
};

export const shadows = {
  level1: elevation(1, 0.05, 2, 1),
  level2: elevation(2, 0.08, 4, 2),
  level3: elevation(3, 0.12, 8, 4),
  level4: elevation(4, 0.16, 16, 8),
  level5: elevation(5, 0.2, 24, 16),
} as const;
