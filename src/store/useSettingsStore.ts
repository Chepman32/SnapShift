import { create } from 'zustand';
import type { AppSettings } from '../types/image';
import { readJson, storageKeys, writeJson } from '../services/storage/mmkv';
import { analytics } from '../services/analytics/analyticsService';

const defaultSettings: AppSettings = {
  quality: 'high',
  preserveMetadata: true,
  autoSaveToPhotos: true,
  fileNamingPattern: 'suffix',
  customPattern: '{name}_{ts}',
  hapticsEnabled: true,
  soundEnabled: true,
  theme: 'system',
  analyticsEnabled: true,
};

interface SettingsState {
  settings: AppSettings;
  hydrate: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: defaultSettings,

  hydrate: async () => {
    const stored = readJson<AppSettings>(storageKeys.settings, defaultSettings);
    set({ settings: { ...defaultSettings, ...stored } });
    analytics.setEnabled(stored.analyticsEnabled ?? true);
  },

  updateSettings: patch => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    writeJson(storageKeys.settings, next);

    if (patch.analyticsEnabled !== undefined) {
      analytics.setEnabled(patch.analyticsEnabled);
    }
  },

  resetSettings: () => {
    set({ settings: defaultSettings });
    writeJson(storageKeys.settings, defaultSettings);
    analytics.setEnabled(true);
  },
}));
