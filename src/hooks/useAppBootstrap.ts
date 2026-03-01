import { useEffect, useState } from 'react';
import { analytics } from '../services/analytics/analyticsService';
import { fileSystemService } from '../services/file-system/fileSystemService';
import { useHistoryStore } from '../store/useHistoryStore';
import { useSettingsStore } from '../store/useSettingsStore';

export const useAppBootstrap = () => {
  const [bootstrapped, setBootstrapped] = useState(false);
  const hydrateSettings = useSettingsStore(state => state.hydrate);
  const hydrateHistory = useHistoryStore(state => state.hydrate);

  useEffect(() => {
    const initialize = async () => {
      await Promise.all([
        fileSystemService.ensureAppDirectories(),
        fileSystemService.clearTempDirectory(),
        hydrateSettings(),
        hydrateHistory(),
      ]);

      analytics.track('app_bootstrapped');
      setBootstrapped(true);
    };

    initialize();
  }, [hydrateHistory, hydrateSettings]);

  return bootstrapped;
};
