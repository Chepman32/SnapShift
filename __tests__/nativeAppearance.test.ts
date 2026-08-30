import { applyAppearancePreferenceForPlatform } from '../src/theme/nativeAppearance';

describe('native appearance', () => {
  it('uses the Android activity bridge for explicit and system themes', () => {
    const setColorScheme = jest.fn();
    const setStandardColorScheme = jest.fn();
    const nativeAppearance = { setColorScheme };

    applyAppearancePreferenceForPlatform(
      'light',
      'android',
      nativeAppearance,
      setStandardColorScheme,
    );
    applyAppearancePreferenceForPlatform(
      'dark',
      'android',
      nativeAppearance,
      setStandardColorScheme,
    );
    applyAppearancePreferenceForPlatform(
      'system',
      'android',
      nativeAppearance,
      setStandardColorScheme,
    );

    expect(setColorScheme.mock.calls).toEqual([
      ['light'],
      ['dark'],
      ['system'],
    ]);
    expect(setStandardColorScheme).not.toHaveBeenCalled();
  });
});
