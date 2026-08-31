import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { notificationService } from '../services/notifications/notificationService';

export const useInactivityReminders = (enabled: boolean) => {
  const operationQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const enqueue = (operation: () => Promise<unknown>) => {
      operationQueue.current = operationQueue.current
        .then(async () => {
          await operation();
        })
        .catch(() => undefined);
    };

    enqueue(notificationService.cancelInactivityReminders);

    if (!enabled) {
      return undefined;
    }

    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        enqueue(notificationService.cancelInactivityReminders);
      } else if (nextState === 'background') {
        enqueue(notificationService.scheduleInactivityReminders);
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => subscription.remove();
  }, [enabled]);
};
