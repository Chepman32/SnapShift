import { logger } from '../../utils/logger';

interface AnalyticsEventPayload {
  [key: string]: string | number | boolean | undefined;
}

class AnalyticsService {
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  track(name: string, payload?: AnalyticsEventPayload) {
    if (!this.enabled) {
      return;
    }

    // Placeholder for Firebase/Amplitude/etc integration.
    logger.info(`analytics:${name}`, payload);
  }
}

export const analytics = new AnalyticsService();
