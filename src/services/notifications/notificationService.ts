import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  TriggerType,
  type TimestampTrigger,
} from '@notifee/react-native';
import { Linking, Platform } from 'react-native';
import i18n from '../../locales/i18n';

const DAY_MS = 24 * 60 * 60 * 1000;
const CHANNEL_ID = 'inactivity-reminders';

export const INACTIVITY_REMINDER_IDS = [
  'inactivity-reminder-7-days',
  'inactivity-reminder-21-days',
] as const;

export const INACTIVITY_REMINDER_DELAYS_MS = [7 * DAY_MS, 21 * DAY_MS] as const;

const isPermissionGranted = (authorizationStatus: AuthorizationStatus) =>
  authorizationStatus === AuthorizationStatus.AUTHORIZED ||
  authorizationStatus === AuthorizationStatus.PROVISIONAL;

const translate = (key: string) => String(i18n.t(key));

const reminders = [
  {
    id: INACTIVITY_REMINDER_IDS[0],
    delayMs: INACTIVITY_REMINDER_DELAYS_MS[0],
    titleKey: 'notifications:reminders.first.title',
    bodyKey: 'notifications:reminders.first.body',
  },
  {
    id: INACTIVITY_REMINDER_IDS[1],
    delayMs: INACTIVITY_REMINDER_DELAYS_MS[1],
    titleKey: 'notifications:reminders.second.title',
    bodyKey: 'notifications:reminders.second.body',
  },
] as const;

export const notificationService = {
  hasPermission: async (): Promise<boolean> => {
    try {
      const settings = await notifee.getNotificationSettings();
      return isPermissionGranted(settings.authorizationStatus);
    } catch {
      return false;
    }
  },

  requestPermission: async (): Promise<boolean> => {
    try {
      const settings = await notifee.requestPermission({
        alert: true,
        badge: false,
        sound: false,
      });
      return isPermissionGranted(settings.authorizationStatus);
    } catch {
      return false;
    }
  },

  requestPermissionFromSettings: async (): Promise<boolean> => {
    const granted = await notificationService.requestPermission();
    if (granted) {
      return true;
    }

    try {
      if (Platform.OS === 'ios') {
        await Linking.openSettings();
      } else {
        await notifee.openNotificationSettings();
      }
    } catch {
      // Keep the recovery switch visible if the system settings screen fails.
    }

    return false;
  },

  cancelInactivityReminders: async (): Promise<void> => {
    await notifee.cancelTriggerNotifications([...INACTIVITY_REMINDER_IDS]);
  },

  scheduleInactivityReminders: async (now = Date.now()): Promise<void> => {
    await notificationService.cancelInactivityReminders();

    if (!(await notificationService.hasPermission())) {
      return;
    }

    const channelId = await notifee.createChannel({
      id: CHANNEL_ID,
      name: translate('notifications:channelName'),
      importance: AndroidImportance.LOW,
      vibration: false,
      lights: false,
      badge: false,
    });

    await Promise.all(
      reminders.map(reminder => {
        const trigger: TimestampTrigger = {
          type: TriggerType.TIMESTAMP,
          timestamp: now + reminder.delayMs,
        };

        return notifee.createTriggerNotification(
          {
            id: reminder.id,
            title: translate(reminder.titleKey),
            body: translate(reminder.bodyKey),
            android: {
              channelId,
              pressAction: { id: 'default' },
            },
            ios: {
              interruptionLevel: 'passive',
              foregroundPresentationOptions: {
                badge: false,
                banner: true,
                list: true,
                sound: false,
              },
            },
          },
          trigger,
        );
      }),
    );
  },
};
