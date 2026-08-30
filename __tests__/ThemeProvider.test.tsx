import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeProvider } from '../src/theme/ThemeProvider';

let mockThemePreference: 'light' | 'dark' | 'system' = 'light';
const mockApplyAppearancePreference = jest.fn();

jest.mock('../src/store/useSettingsStore', () => ({
  useSettingsStore: (selector: (state: object) => unknown) =>
    selector({ settings: { theme: mockThemePreference } }),
}));

jest.mock('../src/theme/nativeAppearance', () => ({
  applyAppearancePreference: (preference: string) =>
    mockApplyAppearancePreference(preference),
}));

describe('ThemeProvider', () => {
  it('does not reset a manual theme while changing preference or unmounting', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <ThemeProvider>
          <></>
        </ThemeProvider>,
      );
    });

    mockThemePreference = 'dark';
    act(() => {
      renderer!.update(
        <ThemeProvider>
          <></>
        </ThemeProvider>,
      );
    });

    act(() => renderer!.unmount());

    expect(mockApplyAppearancePreference.mock.calls.map(([scheme]) => scheme)).toEqual([
      'light',
      'dark',
    ]);
  });
});
