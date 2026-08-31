import React from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useInactivityReminders } from '../src/hooks/useInactivityReminders';

const mockCancelInactivityReminders = jest.fn();
const mockScheduleInactivityReminders = jest.fn();

jest.mock('../src/services/notifications/notificationService', () => ({
  notificationService: {
    cancelInactivityReminders: () => mockCancelInactivityReminders(),
    scheduleInactivityReminders: () => mockScheduleInactivityReminders(),
  },
}));

const Harness = ({ enabled }: { enabled: boolean }) => {
  useInactivityReminders(enabled);
  return null;
};

describe('useInactivityReminders', () => {
  let appStateListener: ((state: AppStateStatus) => void) | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCancelInactivityReminders.mockResolvedValue(undefined);
    mockScheduleInactivityReminders.mockResolvedValue(undefined);
    jest.spyOn(AppState, 'addEventListener').mockImplementation(
      (_event, listener) => {
        appStateListener = listener;
        return { remove: jest.fn() };
      },
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
    appStateListener = undefined;
  });

  it('cancels reminders while active and schedules them only on background', async () => {
    await act(async () => {
      TestRenderer.create(<Harness enabled />);
    });

    expect(mockCancelInactivityReminders).toHaveBeenCalledTimes(1);

    await act(async () => appStateListener?.('inactive'));
    expect(mockScheduleInactivityReminders).not.toHaveBeenCalled();

    await act(async () => appStateListener?.('background'));
    expect(mockScheduleInactivityReminders).toHaveBeenCalledTimes(1);

    await act(async () => appStateListener?.('active'));
    expect(mockCancelInactivityReminders).toHaveBeenCalledTimes(2);
  });

  it('does not schedule reminders before onboarding is complete', async () => {
    await act(async () => {
      TestRenderer.create(<Harness enabled={false} />);
    });

    expect(mockCancelInactivityReminders).toHaveBeenCalledTimes(1);
    expect(AppState.addEventListener).not.toHaveBeenCalled();
    expect(mockScheduleInactivityReminders).not.toHaveBeenCalled();
  });

  it('leaves active as the final state when scheduling is still in flight', async () => {
    let finishScheduling: (() => void) | undefined;
    mockScheduleInactivityReminders.mockReturnValue(
      new Promise<void>(resolve => {
        finishScheduling = resolve;
      }),
    );

    await act(async () => {
      TestRenderer.create(<Harness enabled />);
    });

    await act(async () => {
      appStateListener?.('background');
      await Promise.resolve();
    });
    act(() => appStateListener?.('active'));

    expect(mockScheduleInactivityReminders).toHaveBeenCalledTimes(1);
    expect(mockCancelInactivityReminders).toHaveBeenCalledTimes(1);

    await act(async () => {
      finishScheduling?.();
      await Promise.resolve();
    });

    expect(mockCancelInactivityReminders).toHaveBeenCalledTimes(2);
  });
});
