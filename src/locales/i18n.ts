import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as RNLocalize from 'react-native-localize';

import common from './en-US/common.json';
import home from './en-US/home.json';
import history from './en-US/history.json';
import settings from './en-US/settings.json';
import errors from './en-US/errors.json';
import onboarding from './en-US/onboarding.json';
import notifications from './en-US/notifications.json';
import ruCommon from './ru/common.json';
import ruHome from './ru/home.json';
import ruHistory from './ru/history.json';
import ruSettings from './ru/settings.json';
import ruErrors from './ru/errors.json';
import ruOnboarding from './ru/onboarding.json';
import ruNotifications from './ru/notifications.json';
import {
  resolveDeviceLanguage,
  supportedLanguages,
  type SupportedLanguage,
} from './resolveDeviceLanguage';

export const resources = {
  en: {
    common,
    home,
    history,
    settings,
    errors,
    onboarding,
    notifications,
  },
  ru: {
    common: ruCommon,
    home: ruHome,
    history: ruHistory,
    settings: ruSettings,
    errors: ruErrors,
    onboarding: ruOnboarding,
    notifications: ruNotifications,
  },
};

export const getSystemLanguage = (): SupportedLanguage => {
  return resolveDeviceLanguage(RNLocalize.getLocales());
};

export const changeAppLanguage = (
  preference: SupportedLanguage | 'system',
): Promise<unknown> => {
  const language = preference === 'system' ? getSystemLanguage() : preference;
  return i18n.changeLanguage(language);
};

i18n.use(initReactI18next).init({
  compatibilityJSON: 'v4',
  resources,
  lng: getSystemLanguage(),
  fallbackLng: 'en',
  supportedLngs: supportedLanguages,
  interpolation: {
    escapeValue: false,
  },
  defaultNS: 'common',
  ns: [
    'common',
    'home',
    'history',
    'settings',
    'errors',
    'onboarding',
    'notifications',
  ],
});

export default i18n;
