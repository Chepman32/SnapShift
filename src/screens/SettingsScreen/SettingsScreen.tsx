import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  AppState,
  type ColorValue,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  type ViewStyle,
  View,
} from 'react-native';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
  useBottomSheetSpringConfigs,
} from '@gorhom/bottom-sheet';
import { ReduceMotion } from 'react-native-reanimated';
import Feather from 'react-native-vector-icons/Feather';
import RNFS from 'react-native-fs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { theme } from '../../theme';
import { AppText } from '../../components/common/AppText';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SettingRow } from '../../components/common/SettingRow';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { PressableScale } from '../../components/common/PressableScale';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { fileSystemService } from '../../services/file-system/fileSystemService';
import type { AppSettings } from '../../types/image';
import { formatBytes } from '../../utils/formatters';
import { analytics } from '../../services/analytics/analyticsService';
import { getSpringConfig } from '../../motion/motion';
import { notificationService } from '../../services/notifications/notificationService';

interface SettingsScreenProps {
  active: boolean;
}

type SettingsSheetMode =
  | 'quality'
  | 'naming'
  | 'appearance'
  | 'language'
  | null;

const renderSettingsBackdrop = (
  props: React.ComponentProps<typeof BottomSheetBackdrop>,
) => (
  <BottomSheetBackdrop
    {...props}
    opacity={0.35}
    appearsOnIndex={0}
    disappearsOnIndex={-1}
    pressBehavior="close"
  />
);

const getStorageSegmentStyle = (
  size: number,
  totalSize: number,
  backgroundColor: ColorValue,
): ViewStyle => ({
  width:
    totalSize === 0
      ? '0%'
      : (`${(size / totalSize) * 100}%` as `${number}%`),
  backgroundColor,
});

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ active }) => {
  const { t } = useTranslation(['common', 'settings']);
  const insets = useSafeAreaInsets();
  const [storage, setStorage] = useState({
    originalsSize: 0,
    convertedSize: 0,
    cacheSize: 0,
    tempSize: 0,
    totalSize: 0,
  });
  const [sheetMode, setSheetMode] = useState<SettingsSheetMode>(null);
  const [notificationPermissionGranted, setNotificationPermissionGranted] =
    useState<boolean | null>(null);

  const settings = useSettingsStore(state => state.settings);
  const updateSettings = useSettingsStore(state => state.updateSettings);
  const resetSettings = useSettingsStore(state => state.resetSettings);
  const clearHistory = useHistoryStore(state => state.clearHistory);
  const history = useHistoryStore(state => state.history);

  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['70%'], []);
  const modalSpring = getSpringConfig('modal');
  const sheetAnimationConfigs = useBottomSheetSpringConfigs({
    damping: modalSpring.damping,
    stiffness: modalSpring.stiffness,
    mass: modalSpring.mass,
    energyThreshold: 0.000001,
    overshootClamping: false,
    reduceMotion: ReduceMotion.System,
  });

  useEffect(() => {
    if (active) {
      analytics.track('screen_viewed', { screen: 'settings' });
    }
  }, [active]);

  const refreshNotificationPermission = useCallback(async () => {
    if (!active) {
      return;
    }

    const granted = await notificationService.hasPermission();
    setNotificationPermissionGranted(granted);
  }, [active]);

  useEffect(() => {
    if (!active) {
      return undefined;
    }

    refreshNotificationPermission();
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        refreshNotificationPermission();
      }
    });

    return () => subscription.remove();
  }, [active, refreshNotificationPermission]);

  useEffect(() => {
    const loadStorage = async () => {
      const usage = await fileSystemService.getStorageUsage();
      setStorage(usage);
    };

    loadStorage();
  }, [history.length]);

  const openSheet = (mode: SettingsSheetMode) => {
    setSheetMode(mode);
  };

  const closeSheet = () => {
    if (bottomSheetRef.current) {
      bottomSheetRef.current.close();
    } else {
      setSheetMode(null);
    }
  };

  const clearCache = async () => {
    Alert.alert(
      t('settings:alerts.clearCache.title'),
      t('settings:alerts.clearCache.message', {
        size: formatBytes(storage.cacheSize),
      }),
      [
        { text: t('common:buttons.cancel'), style: 'cancel' },
        {
          text: t('common:buttons.clear'),
          style: 'destructive',
          onPress: async () => {
            await fileSystemService.clearThumbnailCache();
            const usage = await fileSystemService.getStorageUsage();
            setStorage(usage);
          },
        },
      ],
    );
  };

  const exportHistory = async () => {
    const header =
      'id,sourceFormat,targetFormat,totalImages,successCount,failedCount,totalSizeBefore,totalSizeAfter,createdAt\n';
    const rows = history
      .map(
        item =>
          `${item.id},${item.sourceFormat},${item.targetFormat},${item.totalImages},${item.successCount},${item.failedCount},${item.totalSizeBefore},${item.totalSizeAfter},${item.createdAt}`,
      )
      .join('\n');

    const csv = `${header}${rows}`;
    const path = `${
      RNFS.TemporaryDirectoryPath
    }/uzhimator-history-${Date.now()}.csv`;
    await RNFS.writeFile(path, csv, 'utf8');

    await Share.share({
      title: t('settings:exportHistoryTitle'),
      url: `file://${path}`,
    });
  };

  const deleteAllHistory = () => {
    Alert.alert(
      t('settings:alerts.deleteHistory.title'),
      t('settings:alerts.deleteHistory.message'),
      [
        { text: t('common:buttons.cancel'), style: 'cancel' },
        {
          text: t('common:buttons.delete'),
          style: 'destructive',
          onPress: () => clearHistory(),
        },
      ],
    );
  };

  const requestNotificationPermission = async (value: boolean) => {
    if (!value) {
      return;
    }

    const granted =
      await notificationService.requestPermissionFromSettings();
    setNotificationPermissionGranted(granted);
  };

  const renderQualitySheet = () => {
    const options: AppSettings['quality'][] = [
      'low',
      'medium',
      'high',
      'maximum',
    ];
    return (
      <BottomSheetView style={styles.sheetContent}>
        <AppText variant="headlineMedium">
          {t('settings:quality.title')}
        </AppText>
        <View style={styles.sheetOptions}>
          {options.map(option => {
            const selected = settings.quality === option;
            return (
              <PressableScale
                key={option}
                onPress={() => {
                  updateSettings({ quality: option });
                  closeSheet();
                }}
                style={[
                  styles.optionRow,
                  selected && {
                    backgroundColor: theme.colors.primarySubtle,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <AppText variant="bodyMedium">
                  {t(`settings:quality.${option}`)}
                </AppText>
                <AppText variant="captionLarge" color={theme.colors.gray600}>
                  {option === 'low'
                    ? t('settings:quality.lowDescription')
                    : option === 'maximum'
                    ? t('settings:quality.maximumDescription')
                    : t('settings:quality.standardDescription')}
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      </BottomSheetView>
    );
  };

  const renderNamingSheet = () => {
    const options: AppSettings['fileNamingPattern'][] = [
      'keep-original',
      'suffix',
      'timestamp',
      'custom',
    ];

    const labels: Record<AppSettings['fileNamingPattern'], string> = {
      'keep-original': t('settings:naming.keepOriginal'),
      suffix: t('settings:naming.suffix'),
      timestamp: t('settings:naming.timestamp'),
      custom: t('settings:naming.custom'),
    };

    return (
      <BottomSheetView style={styles.sheetContent}>
        <AppText variant="headlineMedium">{t('settings:naming.title')}</AppText>
        <View style={styles.sheetOptions}>
          {options.map(option => {
            const selected = settings.fileNamingPattern === option;
            return (
              <PressableScale
                key={option}
                onPress={() => {
                  updateSettings({ fileNamingPattern: option });
                  closeSheet();
                }}
                style={[
                  styles.optionRow,
                  selected && {
                    backgroundColor: theme.colors.primarySubtle,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <AppText variant="bodyMedium">{labels[option]}</AppText>
                <AppText variant="captionLarge" color={theme.colors.gray600}>
                  {option === 'custom'
                    ? settings.customPattern
                    : option === 'suffix'
                    ? 'photo_reduced.jpg'
                    : option === 'timestamp'
                    ? 'photo_1700000000.jpg'
                    : 'photo.jpg'}
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      </BottomSheetView>
    );
  };

  const renderAppearanceSheet = () => {
    const options: AppSettings['theme'][] = ['light', 'dark', 'system'];

    return (
      <BottomSheetView style={styles.sheetContent}>
        <AppText variant="headlineMedium">
          {t('settings:appearance.title')}
        </AppText>
        <View style={styles.sheetOptions}>
          {options.map(option => {
            const selected = settings.theme === option;
            return (
              <PressableScale
                key={option}
                onPress={() => {
                  updateSettings({ theme: option });
                  closeSheet();
                }}
                style={[
                  styles.optionRow,
                  selected && {
                    backgroundColor: theme.colors.primarySubtle,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <AppText variant="bodyMedium">
                  {t(`settings:appearance.${option}`)}
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      </BottomSheetView>
    );
  };

  const renderLanguageSheet = () => {
    const options: AppSettings['language'][] = ['system', 'en', 'ru'];
    const labels: Record<AppSettings['language'], string> = {
      system: t('settings:language.system'),
      en: t('settings:language.english'),
      ru: t('settings:language.russian'),
    };

    return (
      <BottomSheetView style={styles.sheetContent}>
        <AppText variant="headlineMedium">
          {t('settings:language.title')}
        </AppText>
        <View style={styles.sheetOptions}>
          {options.map(option => {
            const selected = settings.language === option;
            return (
              <PressableScale
                key={option}
                onPress={() => {
                  updateSettings({ language: option });
                  closeSheet();
                }}
                style={[
                  styles.optionRow,
                  selected && {
                    backgroundColor: theme.colors.primarySubtle,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <AppText variant="bodyMedium">{labels[option]}</AppText>
              </PressableScale>
            );
          })}
        </View>
      </BottomSheetView>
    );
  };

  const renderSheetContent = (): React.ReactNode => {
    switch (sheetMode) {
      case 'quality':
        return renderQualitySheet();
      case 'naming':
        return renderNamingSheet();
      case 'appearance':
        return renderAppearanceSheet();
      case 'language':
        return renderLanguageSheet();
      case null:
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <View
        style={[styles.header, { paddingTop: insets.top + theme.spacing.md }]}
      >
        <AppText variant="displayMedium">{t('settings:title')}</AppText>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader title={t('settings:sections.conversion')} />
        <View style={styles.card}>
          <SettingRow
            icon="sliders"
            title={t('settings:rows.quality')}
            subtitle={t(`settings:quality.${settings.quality}`)}
            onPress={() => openSheet('quality')}
          />

          <SettingRow
            icon="info"
            title={t('settings:rows.metadata')}
            subtitle={t('settings:descriptions.metadata')}
            toggleValue={settings.preserveMetadata}
            onToggle={value => updateSettings({ preserveMetadata: value })}
          />

          <SettingRow
            icon="image"
            iconColor={theme.formatColors.png}
            title={t('settings:rows.autoSave')}
            subtitle={t('settings:descriptions.autoSave')}
            toggleValue={settings.autoSaveToPhotos}
            onToggle={value => updateSettings({ autoSaveToPhotos: value })}
          />

          <SettingRow
            icon="file-text"
            iconColor={theme.formatColors.webp}
            title={t('settings:rows.naming')}
            subtitle={
              settings.fileNamingPattern === 'keep-original'
                ? t('settings:naming.keepOriginal')
                : settings.fileNamingPattern === 'suffix'
                ? t('settings:naming.suffix')
                : settings.fileNamingPattern === 'timestamp'
                ? t('settings:naming.timestamp')
                : t('settings:naming.custom')
            }
            onPress={() => openSheet('naming')}
            isLast
          />
        </View>

        <SectionHeader title={t('settings:sections.storage')} />
        <View style={styles.card}>
          <View style={styles.storageCard}>
            <Feather name="hard-drive" size={48} color={theme.colors.primary} />
            <AppText
              variant="bodySmall"
              color={theme.colors.gray600}
              style={styles.storageLabel}
            >
              {t('settings:storage.label')}
            </AppText>
            <AppText variant="headlineLarge" style={styles.storageValue}>
              {t('settings:storage.used', {
                size: formatBytes(storage.totalSize),
              })}
            </AppText>
            <View style={styles.storageBar}>
              <View
                style={[
                  styles.storageSegment,
                  getStorageSegmentStyle(
                    storage.originalsSize,
                    storage.totalSize,
                    theme.colors.primary,
                  ),
                ]}
              />
              <View
                style={[
                  styles.storageSegment,
                  getStorageSegmentStyle(
                    storage.convertedSize,
                    storage.totalSize,
                    theme.formatColors.png,
                  ),
                ]}
              />
              <View
                style={[
                  styles.storageSegment,
                  getStorageSegmentStyle(
                    storage.cacheSize,
                    storage.totalSize,
                    theme.colors.gray400,
                  ),
                ]}
              />
            </View>

            <View style={styles.legendRow}>
              <AppText variant="captionSmall">
                {t('settings:storage.originals', {
                  size: formatBytes(storage.originalsSize),
                })}
              </AppText>
              <AppText variant="captionSmall">
                {t('settings:storage.reduced', {
                  size: formatBytes(storage.convertedSize),
                })}
              </AppText>
              <AppText variant="captionSmall">
                {t('settings:storage.cache', {
                  size: formatBytes(storage.cacheSize),
                })}
              </AppText>
            </View>

            <PrimaryButton
              label={t('settings:rows.clearCache')}
              icon="trash-2"
              variant="secondary"
              onPress={clearCache}
              style={styles.clearCacheButton}
            />
          </View>
        </View>

        <SectionHeader title={t('settings:sections.general')} />
        <View style={styles.card}>
          {notificationPermissionGranted === false ? (
            <SettingRow
              icon="bell"
              iconColor={theme.colors.primary}
              title={t('settings:rows.notifications')}
              subtitle={t('settings:descriptions.notifications')}
              toggleValue={false}
              onToggle={requestNotificationPermission}
            />
          ) : null}

          <SettingRow
            icon="smartphone"
            iconColor={theme.formatColors.heic}
            title={t('settings:rows.haptics')}
            subtitle={t('settings:descriptions.haptics')}
            toggleValue={settings.hapticsEnabled}
            onToggle={value => updateSettings({ hapticsEnabled: value })}
          />

          <SettingRow
            icon="volume-2"
            iconColor={theme.formatColors.heic}
            title={t('settings:rows.sounds')}
            subtitle={t('settings:descriptions.sounds')}
            toggleValue={settings.soundEnabled}
            onToggle={value => updateSettings({ soundEnabled: value })}
          />

          <SettingRow
            icon="moon"
            iconColor={theme.colors.primary}
            title={t('settings:rows.appearance')}
            subtitle={t(`settings:appearance.${settings.theme}`)}
            onPress={() => openSheet('appearance')}
          />

          <SettingRow
            icon="globe"
            iconColor={theme.colors.primary}
            title={t('settings:rows.language')}
            subtitle={
              settings.language === 'system'
                ? t('settings:language.system')
                : settings.language === 'ru'
                ? t('settings:language.russian')
                : t('settings:language.english')
            }
            onPress={() => openSheet('language')}
            isLast
          />
        </View>

        <SectionHeader title={t('settings:sections.about')} />
        <View style={styles.card}>
          <SettingRow
            icon="code"
            iconColor={theme.colors.gray700}
            title={t('settings:about.licenses')}
            onPress={() =>
              Linking.openURL('https://github.com/Chepman32/Uzhimator').catch(
                () => Alert.alert(t('common:linkFailed')),
              )
            }
            isLast
          />
        </View>

        <SectionHeader title={t('settings:sections.advanced')} />
        <View style={styles.card}>
          <SettingRow
            icon="rotate-ccw"
            iconColor={theme.colors.warning}
            title={t('settings:rows.resetSettings')}
            subtitle={t('settings:descriptions.resetSettings')}
            onPress={() => {
              Alert.alert(
                t('settings:alerts.reset.title'),
                t('settings:alerts.reset.message'),
                [
                  { text: t('common:buttons.cancel'), style: 'cancel' },
                  {
                    text: t('settings:rows.resetSettings'),
                    style: 'destructive',
                    onPress: () => resetSettings(),
                  },
                ],
              );
            }}
          />

          <SettingRow
            icon="download"
            iconColor={theme.formatColors.webp}
            title={t('settings:rows.exportHistory')}
            subtitle={t('settings:descriptions.exportHistory')}
            onPress={exportHistory}
          />

          <SettingRow
            icon="trash-2"
            iconColor={theme.colors.error}
            title={t('settings:rows.deleteAllHistory')}
            subtitle={t('settings:descriptions.deleteAllHistory')}
            onPress={deleteAllHistory}
            isLast
          />
        </View>
      </ScrollView>

      {sheetMode !== null ? (
        <BottomSheet
          ref={bottomSheetRef}
          index={0}
          snapPoints={snapPoints}
          animationConfigs={sheetAnimationConfigs}
          animateOnMount
          enablePanDownToClose
          overDragResistanceFactor={2.15}
          onClose={() => setSheetMode(null)}
          backdropComponent={renderSettingsBackdrop}
          backgroundStyle={styles.sheetBackground}
          handleIndicatorStyle={styles.sheetHandle}
        >
          {renderSheetContent()}
        </BottomSheet>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.surfaceRaised,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    ...theme.shadows.level1,
  },
  scroll: {
    flex: 1,
  },
  card: {
    backgroundColor: theme.colors.surfaceRaised,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    ...theme.shadows.level2,
  },
  storageCard: {
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  storageLabel: {
    marginTop: theme.spacing.sm,
  },
  storageValue: {
    marginTop: theme.spacing.xs,
  },
  storageBar: {
    width: '100%',
    marginTop: theme.spacing.md,
    height: 8,
    borderRadius: theme.radius.circular,
    overflow: 'hidden',
    backgroundColor: theme.colors.gray200,
    flexDirection: 'row',
  },
  storageSegment: {
    height: '100%',
  },
  legendRow: {
    width: '100%',
    marginTop: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  clearCacheButton: {
    marginTop: theme.spacing.md,
    width: '100%',
    minHeight: 52,
    borderRadius: theme.radius.md,
  },
  sheetBackground: {
    backgroundColor: theme.colors.surfaceRaised,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
  },
  sheetHandle: {
    width: 40,
    backgroundColor: theme.colors.gray300,
  },
  sheetContent: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
  },
  sheetOptions: {
    marginTop: theme.spacing.md,
    rowGap: theme.spacing.sm,
  },
  optionRow: {
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
  },
});
