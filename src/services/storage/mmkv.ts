import { createMMKV } from 'react-native-mmkv';

export const storage = createMMKV({
  id: 'uzhimator-storage',
});

export const storageKeys = {
  settings: 'settings',
  history: 'history',
  queue: 'queue',
  analyticsOptOut: 'analytics_opt_out',
  crashRecoveryFlag: 'crash_recovery_flag',
  onboarding: 'onboarding_v1',
} as const;

export const readJson = <T>(key: string, fallback: T): T => {
  const value = storage.getString(key);
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const writeJson = <T>(key: string, value: T): void => {
  storage.set(key, JSON.stringify(value));
};

export const removeKey = (key: string): void => {
  storage.remove(key);
};
