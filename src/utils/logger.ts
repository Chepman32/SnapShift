export const logger = {
  info: (message: string, context?: unknown) => {
    if (__DEV__) {
      console.log(`[SnapShift] ${message}`, context ?? '');
    }
  },
  warn: (message: string, context?: unknown) => {
    console.warn(`[SnapShift] ${message}`, context ?? '');
  },
  error: (message: string, context?: unknown) => {
    console.error(`[SnapShift] ${message}`, context ?? '');
  },
};
