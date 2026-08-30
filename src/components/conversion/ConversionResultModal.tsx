import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import type { ConversionResult } from '../../types/image';
import { theme } from '../../theme';
import { formatBytes } from '../../utils/formatters';
import { AppText } from '../common/AppText';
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
  const state = useMemo(() => {
    if (!result) {
      return 'none';
    }

    if (result.successful.length > 0 && result.failed.length === 0) {
      return 'success';
    }

    if (result.successful.length > 0 && result.failed.length > 0) {
      return 'partial';
    }

    return 'failure';
  }, [result]);

  if (!result || state === 'none') {
    return null;
  }

  const total = result.successful.length + result.failed.length;
  const totalBefore = result.successful.reduce((sum, item) => sum + item.originalSize, 0);
  const totalAfter = result.successful.reduce((sum, item) => sum + item.outputSize, 0);
  const savedBytes = Math.max(totalBefore - totalAfter, 0);
  const savedPercent = totalBefore > 0 ? Math.round((savedBytes / totalBefore) * 100) : 0;

  const visual = {
    success: {
      icon: 'check-circle',
      color: theme.colors.success,
      title: 'Reduction Complete',
      subtitle: `Saved ${formatBytes(savedBytes)} (${savedPercent}%) across ${result.successful.length} images`,
      background: theme.colors.successBackground,
    },
    partial: {
      icon: 'alert-triangle',
      color: theme.colors.warning,
      title: `${result.successful.length} of ${total} images reduced`,
      subtitle: `${result.failed.length} images failed. Saved ${formatBytes(savedBytes)} so far`,
      background: theme.colors.warningBackground,
    },
    failure: {
      icon: 'x-circle',
      color: theme.colors.error,
      title: 'Reduction Failed',
      subtitle:
        result.failed[0]?.reason ?? 'All files failed due to an unknown error.',
      background: theme.colors.errorBackground,
    },
  }[state];

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        testID="conversion-result-modal-overlay"
        style={styles.overlay}
        onPress={onClose}
      >
        <View
          testID="conversion-result-modal-card"
          style={[styles.card, { backgroundColor: visual.background }]}
          onStartShouldSetResponder={() => true}
        >
          <Feather name={visual.icon} size={80} color={visual.color} />
          <AppText variant="headlineMedium" style={styles.title}>
            {visual.title}
          </AppText>
          <AppText variant="bodyMedium" color={theme.colors.gray700} style={styles.subtitle}>
            {visual.subtitle}
          </AppText>

          <PrimaryButton
            label="View Reduced Images"
            icon="folder-open"
            onPress={onViewResults}
            style={styles.button}
            variant={state === 'success' ? 'primary' : 'secondary'}
          />

          {result.failed.length > 0 ? (
            <PrimaryButton
              label="Retry Failed"
              icon="repeat"
              variant="secondary"
              onPress={onRetryFailed}
              style={styles.smallButton}
            />
          ) : null}

          <PrimaryButton
            label="Reduce More Images"
            icon="plus"
            variant="secondary"
            onPress={onClose}
            style={styles.smallButton}
          />
        </View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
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
