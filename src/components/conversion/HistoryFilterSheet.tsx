import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import BottomSheet, { BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import Slider from '@react-native-community/slider';
import { useTranslation } from 'react-i18next';
import { theme } from '../../theme';
import type { HistoryFilter } from '../../types/image';
import { AppText } from '../common/AppText';
import { PressableScale } from '../common/PressableScale';
import { PrimaryButton } from '../common/PrimaryButton';

interface HistoryFilterSheetProps {
  visible: boolean;
  filter: HistoryFilter;
  onClose: () => void;
  onApply: (filter: HistoryFilter) => void;
  onClear: () => void;
}

const formatPairOptions = [
  'png-jpeg',
  'jpeg-jpeg',
  'heic-jpeg',
  'webp-jpeg',
  'jpeg-webp',
  'png-webp',
  'heic-webp',
  'webp-webp',
];

const dateRangeOptions: HistoryFilter['dateRange'][] = [
  'all',
  'today',
  'week',
  'month',
];

export const HistoryFilterSheet: React.FC<HistoryFilterSheetProps> = ({
  visible,
  filter,
  onClose,
  onApply,
  onClear,
}) => {
  const { t } = useTranslation(['history']);
  const snapPoints = useMemo(() => ['45%', '75%'], []);
  const [draft, setDraft] = useState<HistoryFilter>(filter);

  const toggleFormat = (pair: string) => {
    setDraft(current => ({
      ...current,
      formatPairs: current.formatPairs.includes(pair)
        ? current.formatPairs.filter(item => item !== pair)
        : [...current.formatPairs, pair],
    }));
  };

  if (!visible) {
    return null;
  }

  return (
    <BottomSheet
      index={0}
      snapPoints={snapPoints}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={props => (
        <BottomSheetBackdrop {...props} opacity={0.35} />
      )}
      backgroundStyle={styles.sheetBackground}
      handleIndicatorStyle={styles.handle}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <AppText variant="headlineMedium">
            {t('history:filters.title')}
          </AppText>
          <PressableScale onPress={onClose} style={styles.closeButton}>
            <AppText variant="bodyMedium" color={theme.colors.gray700}>
              {t('history:filters.close')}
            </AppText>
          </PressableScale>
        </View>

        <AppText variant="bodyMedium" style={styles.sectionTitle}>
          {t('history:filters.dateRange')}
        </AppText>
        <View style={styles.rowWrap}>
          {dateRangeOptions.map(option => {
            const selected = draft.dateRange === option;
            return (
              <PressableScale
                key={option}
                onPress={() =>
                  setDraft(current => ({ ...current, dateRange: option }))
                }
                style={[
                  styles.chip,
                  selected && {
                    backgroundColor: theme.colors.primary,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <AppText
                  variant="captionLarge"
                  color={selected ? theme.colors.white : theme.colors.gray700}
                >
                  {t(
                    option === 'all'
                      ? 'history:filters.allTime'
                      : option === 'week'
                      ? 'history:filters.thisWeek'
                      : option === 'month'
                      ? 'history:filters.thisMonth'
                      : 'history:filters.today',
                  )}
                </AppText>
              </PressableScale>
            );
          })}
        </View>

        <AppText variant="bodyMedium" style={styles.sectionTitle}>
          {t('history:filters.outputFormat')}
        </AppText>
        <View style={styles.rowWrap}>
          {formatPairOptions.map(pair => {
            const selected = draft.formatPairs.includes(pair);
            return (
              <PressableScale
                key={pair}
                onPress={() => toggleFormat(pair)}
                style={[
                  styles.chip,
                  selected && {
                    backgroundColor: theme.colors.primary,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <AppText
                  variant="captionLarge"
                  color={selected ? theme.colors.white : theme.colors.gray700}
                >
                  {pair.toUpperCase().replace('-', ' → ')}
                </AppText>
              </PressableScale>
            );
          })}
        </View>

        <AppText variant="bodyMedium" style={styles.sectionTitle}>
          {t('history:filters.finalBatchSize')}
        </AppText>

        <View style={styles.sliderWrap}>
          <Slider
            minimumValue={0}
            maximumValue={100}
            step={1}
            minimumTrackTintColor={theme.colors.primary}
            maximumTrackTintColor={theme.colors.gray200}
            thumbTintColor={theme.colors.primary}
            value={draft.maxSizeMb ?? 100}
            onValueChange={value =>
              setDraft(current => ({ ...current, maxSizeMb: value }))
            }
          />
          <View style={styles.sliderLabels}>
            <AppText variant="captionLarge" color={theme.colors.gray700}>
              {t('history:filters.min', { size: draft.minSizeMb ?? 0 })}
            </AppText>
            <AppText variant="captionLarge" color={theme.colors.gray700}>
              {t('history:filters.max', { size: draft.maxSizeMb ?? 100 })}
            </AppText>
          </View>
        </View>

        <PrimaryButton
          label={t('history:filters.apply')}
          onPress={() => onApply(draft)}
          style={styles.actionButton}
        />
        <PrimaryButton
          label={t('history:filters.clear')}
          onPress={() => {
            onClear();
            setDraft(filter);
          }}
          variant="secondary"
          style={styles.secondaryAction}
        />
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: theme.colors.white,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
  },
  handle: {
    width: 40,
    backgroundColor: theme.colors.gray300,
  },
  container: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  sectionTitle: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: theme.spacing.xs,
    columnGap: theme.spacing.xs,
  },
  chip: {
    height: 36,
    borderRadius: theme.radius.circular,
    borderWidth: 1.5,
    borderColor: theme.colors.gray300,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
  },
  sliderWrap: {
    marginTop: theme.spacing.sm,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    marginTop: theme.spacing.lg,
    height: 52,
    borderRadius: theme.radius.md,
  },
  secondaryAction: {
    marginTop: theme.spacing.xs,
    height: 44,
    borderRadius: theme.radius.md,
  },
});
