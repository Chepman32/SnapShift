export const supportedLanguages = ['en', 'ru'] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

export interface DeviceLocale {
  languageCode?: string;
  languageTag?: string;
}

const isSupportedLanguage = (value?: string): value is SupportedLanguage => {
  return Boolean(
    value && supportedLanguages.includes(value as SupportedLanguage),
  );
};

const languageFromLocale = ({
  languageCode,
  languageTag,
}: DeviceLocale): SupportedLanguage | undefined => {
  const normalizedCode = languageCode?.toLowerCase();

  if (isSupportedLanguage(normalizedCode)) {
    return normalizedCode;
  }

  const languageFromTag = languageTag?.split(/[-_]/, 1)[0]?.toLowerCase();
  return isSupportedLanguage(languageFromTag) ? languageFromTag : undefined;
};

export const resolveDeviceLanguage = (
  locales: readonly DeviceLocale[],
): SupportedLanguage => {
  return locales.map(languageFromLocale).find(Boolean) ?? 'en';
};
