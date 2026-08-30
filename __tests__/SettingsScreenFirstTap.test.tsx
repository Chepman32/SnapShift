import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SettingsScreen } from '../src/screens/SettingsScreen/SettingsScreen';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');
jest.mock('react-native-reanimated', () => ({
  ReduceMotion: { System: 'system' },
}));
jest.mock('react-native-fs', () => ({
  TemporaryDirectoryPath: '/tmp',
  writeFile: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('@gorhom/bottom-sheet', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  const BottomSheet = ReactModule.forwardRef(
    (
      {
        children,
        index,
        onClose,
      }: { children?: React.ReactNode; index: number; onClose?: () => void },
      ref: React.ForwardedRef<{ close: () => void }>,
    ) => {
      // Mirrors the problematic native lifecycle: a sheet mounted closed does not
      // become visible merely because its index prop changes on the next render.
      const [initialIndex] = ReactModule.useState(index);
      ReactModule.useImperativeHandle(ref, () => ({
        close: () => onClose?.(),
      }));

      return initialIndex === 0
        ? ReactModule.createElement(
            NativeView,
            { testID: 'settings-bottom-sheet' },
            children,
          )
        : null;
    },
  );

  return {
    __esModule: true,
    default: BottomSheet,
    BottomSheetBackdrop: NativeView,
    BottomSheetView: NativeView,
    useBottomSheetSpringConfigs: () => ({}),
  };
});

jest.mock('../src/components/common/SettingRow', () => ({
  SettingRow: ({ title, onPress }: { title: string; onPress?: () => void }) => {
    const ReactModule = require('react');
    const { Pressable: NativePressable } = require('react-native');
    return ReactModule.createElement(NativePressable, {
      accessibilityLabel: title,
      onPress,
    });
  },
}));

jest.mock('../src/components/common/AppText', () => ({
  AppText: ({ children }: { children?: React.ReactNode }) => {
    const ReactModule = require('react');
    const { View: NativeView } = require('react-native');
    return ReactModule.createElement(NativeView, null, children);
  },
}));

jest.mock('../src/components/common/SectionHeader', () => ({
  SectionHeader: () => null,
}));

jest.mock('../src/components/common/PrimaryButton', () => ({
  PrimaryButton: () => null,
}));

jest.mock('../src/components/common/PressableScale', () => ({
  PressableScale: ({ children }: { children?: React.ReactNode }) => {
    const ReactModule = require('react');
    const { View: NativeView } = require('react-native');
    return ReactModule.createElement(NativeView, null, children);
  },
}));

jest.mock('../src/store/useSettingsStore', () => {
  const state = {
    settings: {
      quality: 'high',
      preserveMetadata: true,
      autoSaveToPhotos: true,
      fileNamingPattern: 'suffix',
      customPattern: '',
      hapticsEnabled: true,
      soundEnabled: true,
      theme: 'system',
      language: 'system',
    },
    updateSettings: jest.fn(),
    resetSettings: jest.fn(),
  };

  return { useSettingsStore: (selector: (value: typeof state) => unknown) => selector(state) };
});

jest.mock('../src/store/useHistoryStore', () => {
  const state = { history: [], clearHistory: jest.fn() };
  return { useHistoryStore: (selector: (value: typeof state) => unknown) => selector(state) };
});

jest.mock('../src/services/file-system/fileSystemService', () => ({
  fileSystemService: {
    getStorageUsage: jest.fn().mockResolvedValue({
      originalsSize: 0,
      convertedSize: 0,
      cacheSize: 0,
      tempSize: 0,
      totalSize: 0,
    }),
    clearThumbnailCache: jest.fn(),
  },
}));

jest.mock('../src/services/analytics/analyticsService', () => ({
  analytics: { track: jest.fn() },
}));

describe('SettingsScreen menu sheets', () => {
  it.each([
    'settings:rows.quality',
    'settings:rows.naming',
    'settings:rows.appearance',
    'settings:rows.language',
  ])('opens %s on the first tap', async accessibilityLabel => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    await act(async () => {
      renderer = TestRenderer.create(<SettingsScreen active />);
    });

    expect(
      renderer!.root.findAllByProps({ testID: 'settings-bottom-sheet' }),
    ).toHaveLength(0);

    act(() => {
      renderer!.root.findByProps({ accessibilityLabel }).props.onPress();
    });

    expect(
      renderer!.root.findAllByProps({ testID: 'settings-bottom-sheet' }).length,
    ).toBeGreaterThan(0);
  });
});
