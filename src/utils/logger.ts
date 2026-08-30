export const logger = {
  info: (message: string, context?: unknown) => {
    if (__DEV__) {
      console.log(`[Ужиматор] ${message}`, context ?? '');
    }
  },
  warn: (message: string, context?: unknown) => {
    console.warn(`[Ужиматор] ${message}`, context ?? '');
  },
  error: (message: string, context?: unknown) => {
    console.error(`[Ужиматор] ${message}`, context ?? '');
  },
};
