import React, { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import type { ConversionResult } from '../../types/image';
import { theme } from '../../theme';
import { formatBytes } from '../../utils/formatters';
import { AppText } from '../common/AppText';
import { MotionModal } from '../common/MotionModal';
import { PrimaryButton } from '../common/PrimaryButton';
import { icons } from '../../utils/icons';
import { PressableScale } from '../common/PressableScale';

interface ConversionResultModalProps {
  result?: ConversionResult;
  visible: boolean;
  onClose: () => void;
  onViewResults: () => void;
  onRetryFailed: () => void;
}

export const ConversionResultModal: React.FC<ConversionResultModalProps> = ({
  result,
  visible,
  onClose,
  onViewResults,
  onRetryFailed,
}) => {
  const { t } = useTranslation(['common']);
  const retainedResult = useRef<ConversionResult | undefined>(result);
  if (result) {
    retainedResult.current = result;
  }
  const displayedResult = result ?? retainedResult.current;

  const state = useMemo(() => {
    if (!displayedResult) {
      return 'none';
    }

    if (
      displayedResult.successful.length > 0 &&
      displayedResult.failed.length === 0
    ) {
      return 'success';
    }

    if (
      displayedResult.successful.length > 0 &&
      displayedResult.failed.length > 0
    ) {
      return 'partial';
    }

    return 'failure';
  }, [displayedResult]);

  if (!displayedResult || state === 'none') {
    return null;
  }

  const total = displayedResult.successful.length + displayedResult.failed.length;
  const totalBefore = displayedResult.successful.reduce(
    (sum, item) => sum + item.originalSize,
    0,
  );
  const totalAfter = displayedResult.successful.reduce(
    (sum, item) => sum + item.outputSize,
    0,
  );
  const savedBytes = Math.max(totalBefore - totalAfter, 0);
  const savedPercent =
    totalBefore > 0 ? Math.round((savedBytes / totalBefore) * 100) : 0;

  const visual = {
    success: {
      icon: icons.success,
      color: theme.colors.success,
      title: t('common:result.success.title'),
      subtitle: t('common:result.success.subtitle', {
        saved: formatBytes(savedBytes),
        percent: savedPercent,
        count: displayedResult.successful.length,
      }),
      tint: theme.colors.successBackground,
    },
    partial: {
      icon: icons.warning,
      color: theme.colors.warning,
      title: t('common:result.partial.title', {
        successful: displayedResult.successful.length,
        total,
      }),
      subtitle: t('common:result.partial.subtitle', {
        failed: displayedResult.failed.length,
        saved: formatBytes(savedBytes),
      }),
      tint: theme.colors.warningBackground,
    },
    failure: {
      icon: icons.failure,
      color: theme.colors.error,
      title: t('common:result.failure.title'),
      subtitle: t('common:result.failure.unknown'),
      tint: theme.colors.errorBackground,
    },
  }[state];

  return (
    <MotionModal
      visible={visible}
      onRequestClose={onClose}
      dismissOnBackdrop
      swipeToDismiss
      containerStyle={styles.modalContainer}
      contentStyle={styles.card}
      overlayTestID="conversion-result-modal-overlay"
      contentTestID="conversion-result-modal-card"
    >
      <View style={[styles.iconBadge, { backgroundColor: visual.tint }]}>
        <Feather name={visual.icon} size={28} color={visual.color} />
      </View>
      <AppText variant="headlineMedium" style={styles.title}>
        {visual.title}
      </AppText>
      {savedBytes > 0 ? (
        <AppText variant="headlineLarge" style={styles.metric}>
          {t('common:result.savedMetric', {
            saved: formatBytes(savedBytes),
            percent: savedPercent,
          })}
        </AppText>
      ) : null}
      <AppText variant="bodyMedium" color={theme.colors.gray700} style={styles.subtitle}>
        {visual.subtitle}
      </AppText>

      {displayedResult.failed.length > 0 ? (
        <View style={styles.failureList}>
          {displayedResult.failed.slice(0, 3).map(failure => (
            <View key={failure.id} style={styles.failureRow}>
              <Feather name="alert-circle" size={16} color={theme.colors.error} />
              <AppText variant="bodySmall" numberOfLines={1} style={styles.failureName}>
                {failure.fileName}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      {displayedResult.failed.length > 0 ? (
        <PrimaryButton
          label={t('common:result.retryFailed')}
          icon={icons.retry}
          onPress={onRetryFailed}
          style={styles.button}
        />
      ) : null}

      {displayedResult.successful.length > 0 ? (
        <PrimaryButton
          label={t('common:result.viewImages')}
          icon={icons.viewResults}
          onPress={onViewResults}
          style={displayedResult.failed.length > 0 ? styles.smallButton : styles.button}
          variant={displayedResult.failed.length > 0 ? 'secondary' : 'primary'}
        />
      ) : null}

      <PressableScale
        accessibilityRole="button"
        onPress={onClose}
        style={styles.textAction}
      >
        <AppText variant="bodyMedium" color={theme.colors.gray700}>
          {t('common:result.reduceMore')}
        </AppText>
      </PressableScale>
    </MotionModal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    padding: theme.spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    alignItems: 'stretch',
    backgroundColor: theme.colors.surfaceRaised,
    ...theme.shadows.level5,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  metric: {
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
  failureList: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceMuted,
    rowGap: theme.spacing.xs,
  },
  failureRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
  },
  failureName: {
    flex: 1,
    marginLeft: theme.spacing.xs,
  },
  button: {
    width: '100%',
    marginTop: theme.spacing.lg,
    minHeight: 52,
  },
  smallButton: {
    width: '100%',
    marginTop: theme.spacing.sm,
    minHeight: 48,
  },
  textAction: {
    minHeight: 48,
    marginTop: theme.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
