import { Linking, Platform } from 'react-native';

jest.mock(
  '@notifee/react-native',
  () => ({
    __esModule: true,
    default: {
      cancelTriggerNotifications: jest.fn(),
      createChannel: jest.fn(),
      createTriggerNotification: jest.fn(),
      getNotificationSettings: jest.fn(),
      openNotificationSettings: jest.fn(),
      requestPermission: jest.fn(),
    },
    AndroidImportance: { LOW: 2 },
    AuthorizationStatus: {
      DENIED: 0,
      AUTHORIZED: 1,
      PROVISIONAL: 2,
      NOT_DETERMINED: -1,
    },
    TriggerType: { TIMESTAMP: 0 },
  }),
  { virtual: true },
);

jest.mock('../src/locales/i18n', () => ({
  __esModule: true,
  default: {
    t: (key: string) =>
      ({
        'notifications:channelName': 'Storage reminders',
        'notifications:reminders.first.title': 'We haven’t seen you in a while',
        'notifications:reminders.first.body':
          'Want to compress your recent photos and reclaim some space?',
        'notifications:reminders.second.title': 'Ready for a quick cleanup?',
        'notifications:reminders.second.body':
          'It might be time to free up some storage. Want to take a look?',
      }[key] ?? key),
  },
}));

import notifee, {
  AuthorizationStatus,
  type NotificationSettings,
} from '@notifee/react-native';
import {
  INACTIVITY_REMINDER_DELAYS_MS,
  INACTIVITY_REMINDER_IDS,
  notificationService,
} from '../src/services/notifications/notificationService';

describe('notificationService', () => {
  const mockNotifee = notifee as jest.Mocked<typeof notifee>;
  const originalPlatform = Platform.OS;
  const settingsWithStatus = (
    authorizationStatus: AuthorizationStatus,
  ): NotificationSettings =>
    ({ authorizationStatus } as NotificationSettings);

  beforeEach(() => {
    jest.clearAllMocks();
    mockNotifee.createChannel.mockResolvedValue('inactivity-reminders');
    mockNotifee.createTriggerNotification.mockResolvedValue('scheduled');
    mockNotifee.cancelTriggerNotifications.mockResolvedValue(undefined);
    mockNotifee.openNotificationSettings.mockResolvedValue(undefined);
    jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: originalPlatform,
    });
    jest.restoreAllMocks();
  });

  it.each([
    AuthorizationStatus.AUTHORIZED,
    AuthorizationStatus.PROVISIONAL,
  ])('treats authorization status %s as granted', async authorizationStatus => {
    mockNotifee.getNotificationSettings.mockResolvedValue(
      settingsWithStatus(authorizationStatus),
    );

    await expect(
      notificationService.hasPermission(),
    ).resolves.toBe(true);
  });

  it('requests only quiet notification capabilities', async () => {
    mockNotifee.requestPermission.mockResolvedValue(
      settingsWithStatus(AuthorizationStatus.AUTHORIZED),
    );

    await expect(notificationService.requestPermission()).resolves.toBe(true);
    expect(mockNotifee.requestPermission).toHaveBeenCalledWith({
      alert: true,
      badge: false,
      sound: false,
    });
  });

  it('schedules two sparse, quiet reminders relative to the last app use', async () => {
    const now = Date.UTC(2026, 7, 31, 12);
    mockNotifee.getNotificationSettings.mockResolvedValue(
      settingsWithStatus(AuthorizationStatus.AUTHORIZED),
    );

    await notificationService.scheduleInactivityReminders(now);

    expect(mockNotifee.cancelTriggerNotifications).toHaveBeenCalledWith(
      INACTIVITY_REMINDER_IDS,
    );
    expect(mockNotifee.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'inactivity-reminders',
        importance: 2,
        vibration: false,
      }),
    );
    expect(mockNotifee.createTriggerNotification).toHaveBeenCalledTimes(2);
    expect(mockNotifee.createTriggerNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        id: INACTIVITY_REMINDER_IDS[0],
        title: 'We haven’t seen you in a while',
        android: expect.objectContaining({
          channelId: 'inactivity-reminders',
          pressAction: { id: 'default' },
        }),
        ios: expect.objectContaining({ interruptionLevel: 'passive' }),
      }),
      {
        type: 0,
        timestamp: now + INACTIVITY_REMINDER_DELAYS_MS[0],
      },
    );
    expect(mockNotifee.createTriggerNotification).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        id: INACTIVITY_REMINDER_IDS[1],
        title: 'Ready for a quick cleanup?',
      }),
      {
        type: 0,
        timestamp: now + INACTIVITY_REMINDER_DELAYS_MS[1],
      },
    );
  });

  it('does not schedule reminders without notification permission', async () => {
    mockNotifee.getNotificationSettings.mockResolvedValue(
      settingsWithStatus(AuthorizationStatus.DENIED),
    );

    await notificationService.scheduleInactivityReminders();

    expect(mockNotifee.cancelTriggerNotifications).toHaveBeenCalledWith(
      INACTIVITY_REMINDER_IDS,
    );
    expect(mockNotifee.createTriggerNotification).not.toHaveBeenCalled();
  });

  it('routes an iOS user to system settings when permission cannot be requested again', async () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'ios',
    });
    mockNotifee.requestPermission.mockResolvedValue(
      settingsWithStatus(AuthorizationStatus.DENIED),
    );

    await expect(
      notificationService.requestPermissionFromSettings(),
    ).resolves.toBe(false);

    expect(Linking.openSettings).toHaveBeenCalledTimes(1);
    expect(mockNotifee.openNotificationSettings).not.toHaveBeenCalled();
  });

  it('routes an Android user to notification settings after a repeated denial', async () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'android',
    });
    mockNotifee.requestPermission.mockResolvedValue(
      settingsWithStatus(AuthorizationStatus.DENIED),
    );

    await notificationService.requestPermissionFromSettings();

    expect(mockNotifee.openNotificationSettings).toHaveBeenCalledTimes(1);
    expect(Linking.openSettings).not.toHaveBeenCalled();
  });
});
