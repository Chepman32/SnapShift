import React, { useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import type { ConversionResult } from '../../types/image';
import { theme } from '../../theme';
import { formatBytes } from '../../utils/formatters';
import { AppText } from '../common/AppText';
import { MotionModal } from '../common/MotionModal';
import { PrimaryButton } from '../common/PrimaryButton';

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
      icon: 'check-circle',
      color: theme.colors.success,
      title: t('common:result.success.title'),
      subtitle: t('common:result.success.subtitle', {
        saved: formatBytes(savedBytes),
        percent: savedPercent,
        count: displayedResult.successful.length,
      }),
      background: theme.colors.successBackground,
    },
    partial: {
      icon: 'alert-triangle',
      color: theme.colors.warning,
      title: t('common:result.partial.title', {
        successful: displayedResult.successful.length,
        total,
      }),
      subtitle: t('common:result.partial.subtitle', {
        failed: displayedResult.failed.length,
        saved: formatBytes(savedBytes),
      }),
      background: theme.colors.warningBackground,
    },
    failure: {
      icon: 'x-circle',
      color: theme.colors.error,
      title: t('common:result.failure.title'),
      subtitle: t('common:result.failure.unknown'),
      background: theme.colors.errorBackground,
    },
  }[state];

  return (
    <MotionModal
      visible={visible}
      onRequestClose={onClose}
      dismissOnBackdrop
      swipeToDismiss
      containerStyle={styles.modalContainer}
      contentStyle={[styles.card, { backgroundColor: visual.background }]}
      overlayTestID="conversion-result-modal-overlay"
      contentTestID="conversion-result-modal-card"
    >
      <Feather name={visual.icon} size={80} color={visual.color} />
      <AppText variant="headlineMedium" style={styles.title}>
        {visual.title}
      </AppText>
      <AppText
        variant="bodyMedium"
        color={theme.colors.gray700}
        style={styles.subtitle}
      >
        {visual.subtitle}
      </AppText>

      <PrimaryButton
        label={t('common:result.viewImages')}
        icon="folder-open"
        onPress={onViewResults}
        style={styles.button}
        variant={state === 'success' ? 'primary' : 'secondary'}
      />

      {displayedResult.failed.length > 0 ? (
        <PrimaryButton
          label={t('common:result.retryFailed')}
          icon="repeat"
          variant="secondary"
          onPress={onRetryFailed}
          style={styles.smallButton}
        />
      ) : null}

      <PrimaryButton
        label={t('common:result.reduceMore')}
        icon="plus"
        variant="secondary"
        onPress={onClose}
        style={styles.smallButton}
      />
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
    alignItems: 'center',
    ...theme.shadows.level5,
  },
  title: {
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  button: {
    width: '100%',
    marginTop: theme.spacing.lg,
    height: 52,
  },
  smallButton: {
    width: '100%',
    marginTop: theme.spacing.sm,
    height: 48,
  },
});
