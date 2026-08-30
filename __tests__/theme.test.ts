import { createTheme, resolveColorScheme } from '../src/theme/createTheme';

describe('app theme', () => {
  it('follows the device in system mode', () => {
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', null)).toBe('light');
  });

  it('keeps manual appearance independent of the device', () => {
    expect(resolveColorScheme('light', 'dark')).toBe('light');
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
  });

  it('provides semantic tinted surfaces in both schemes', () => {
    const light = createTheme('light');
    const dark = createTheme('dark');

    expect(light.colors.surface).not.toBe(light.colors.white);
    expect(light.colors.surfaceMuted).not.toBe(light.colors.surface);
    expect(dark.colors.background).not.toBe(light.colors.background);
    expect(dark.colors.textPrimary).not.toBe(light.colors.textPrimary);
  });
});
