import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as RNLocalize from 'react-native-localize';

import common from './en-US/common.json';
import home from './en-US/home.json';
import history from './en-US/history.json';
import settings from './en-US/settings.json';
import errors from './en-US/errors.json';

const resources = {
  'en-US': {
    common,
    home,
    history,
    settings,
    errors,
  },
};

const locale = RNLocalize.getLocales()[0]?.languageTag ?? 'en-US';

i18n.use(initReactI18next).init({
  compatibilityJSON: 'v4',
  resources,
  lng: locale in resources ? locale : 'en-US',
  fallbackLng: 'en-US',
  interpolation: {
    escapeValue: false,
  },
  defaultNS: 'common',
  ns: ['common', 'home', 'history', 'settings', 'errors'],
});

export default i18n;
