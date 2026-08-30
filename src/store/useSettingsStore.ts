import { create } from 'zustand';
import type { AppSettings } from '../types/image';
import { readJson, storageKeys, writeJson } from '../services/storage/mmkv';
import { analytics } from '../services/analytics/analyticsService';
import { changeAppLanguage } from '../locales/i18n';

const defaultSettings: AppSettings = {
  quality: 'high',
  preserveMetadata: true,
  autoSaveToPhotos: true,
  fileNamingPattern: 'suffix',
  customPattern: '{name}_{ts}',
  hapticsEnabled: true,
  soundEnabled: true,
  theme: 'system',
  language: 'system',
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
    const settings = { ...defaultSettings, ...stored };
    set({ settings });
    analytics.setEnabled(stored.analyticsEnabled ?? true);
    await changeAppLanguage(settings.language);
  },

  updateSettings: patch => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    writeJson(storageKeys.settings, next);

    if (patch.analyticsEnabled !== undefined) {
      analytics.setEnabled(patch.analyticsEnabled);
    }

    if (patch.language !== undefined) {
      changeAppLanguage(patch.language).catch(() => undefined);
    }
  },

  resetSettings: () => {
    set({ settings: defaultSettings });
    writeJson(storageKeys.settings, defaultSettings);
    analytics.setEnabled(true);
    changeAppLanguage(defaultSettings.language).catch(() => undefined);
  },
}));
