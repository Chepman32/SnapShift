import { resolveDeviceLanguage } from '../src/locales/resolveDeviceLanguage';
import enCommon from '../src/locales/en-US/common.json';
import enErrors from '../src/locales/en-US/errors.json';
import enHistory from '../src/locales/en-US/history.json';
import enHome from '../src/locales/en-US/home.json';
import enSettings from '../src/locales/en-US/settings.json';
import enNotifications from '../src/locales/en-US/notifications.json';
import ruCommon from '../src/locales/ru/common.json';
import ruErrors from '../src/locales/ru/errors.json';
import ruHistory from '../src/locales/ru/history.json';
import ruHome from '../src/locales/ru/home.json';
import ruSettings from '../src/locales/ru/settings.json';
import ruNotifications from '../src/locales/ru/notifications.json';

const leafKeys = (value: unknown, prefix = ''): string[] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return [prefix];
  }

  return Object.entries(value)
    .flatMap(([key, child]) =>
      leafKeys(child, prefix ? `${prefix}.${key}` : key),
    )
    .sort();
};

describe('resolveDeviceLanguage', () => {
  it('uses Russian when it is the first device language', () => {
    expect(
      resolveDeviceLanguage([
        { languageCode: 'ru', languageTag: 'ru-RU' },
        { languageCode: 'en', languageTag: 'en-US' },
      ]),
    ).toBe('ru');
  });

  it('uses English for an English regional locale', () => {
    expect(
      resolveDeviceLanguage([{ languageCode: 'en', languageTag: 'en-GB' }]),
    ).toBe('en');
  });

  it('uses the first supported fallback in the device preference list', () => {
    expect(
      resolveDeviceLanguage([
        { languageCode: 'uk', languageTag: 'uk-UA' },
        { languageCode: 'ru', languageTag: 'ru-RU' },
      ]),
    ).toBe('ru');
  });

  it('falls back to English when none of the device languages are supported', () => {
    expect(
      resolveDeviceLanguage([{ languageCode: 'de', languageTag: 'de-DE' }]),
    ).toBe('en');
  });
});

describe('Russian translations', () => {
  it.each([
    ['common', enCommon, ruCommon],
    ['errors', enErrors, ruErrors],
    ['history', enHistory, ruHistory],
    ['home', enHome, ruHome],
    ['settings', enSettings, ruSettings],
    ['notifications', enNotifications, ruNotifications],
  ])('has every English %s translation key', (_namespace, english, russian) => {
    expect(leafKeys(russian)).toEqual(leafKeys(english));
  });
});
