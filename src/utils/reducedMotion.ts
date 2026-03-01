import { AccessibilityInfo } from 'react-native';

let reduceMotionEnabled = false;

export const initializeReducedMotion = async (): Promise<boolean> => {
  reduceMotionEnabled = await AccessibilityInfo.isReduceMotionEnabled();
  return reduceMotionEnabled;
};

export const isReducedMotionEnabled = (): boolean => {
  return reduceMotionEnabled;
};
