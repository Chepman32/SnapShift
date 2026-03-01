import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export const useReducedMotion = () => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted) {
        setEnabled(value);
      }
    });

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      setEnabled(value);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return enabled;
};
