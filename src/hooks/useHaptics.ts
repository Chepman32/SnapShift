import { useCallback } from 'react';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { useSettingsStore } from '../store/useSettingsStore';

const options = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

export const useHaptics = () => {
  const enabled = useSettingsStore(state => state.settings.hapticsEnabled);

  const trigger = useCallback(
    (type: 'selection' | 'success' | 'warning' | 'error' | 'light') => {
      if (!enabled) {
        return;
      }

      const map = {
        selection: 'selection',
        success: 'notificationSuccess',
        warning: 'notificationWarning',
        error: 'notificationError',
        light: 'impactLight',
      } as const;

      ReactNativeHapticFeedback.trigger(map[type], options);
    },
    [enabled],
  );

  return {
    trigger,
  };
};
