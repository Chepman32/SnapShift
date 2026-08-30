import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  StyleSheet,
  View,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { theme } from '../../theme';
import { getSpringConfig } from '../../motion/motion';
import type { ConversionProgress, SelectedImage } from '../../types/image';
import { AppText } from '../common/AppText';
import { MotionModal } from '../common/MotionModal';
import { PrimaryButton } from '../common/PrimaryButton';

interface ConversionProgressModalProps {
  visible: boolean;
  progress?: ConversionProgress;
  currentImage?: SelectedImage;
  onCancel: () => void;
}

export const ConversionProgressModal: React.FC<
  ConversionProgressModalProps
> = ({ visible, progress, currentImage, onCancel }) => {
  const { t } = useTranslation(['common']);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const percentage = progress?.percentage ?? 0;
  const animatedPercentage = useSharedValue(percentage);

  useEffect(() => {
    animatedPercentage.value = withSpring(
      Math.max(0, Math.min(percentage, 100)),
      {
        ...getSpringConfig('gentle'),
        reduceMotion: ReduceMotion.System,
      },
    );
  }, [animatedPercentage, percentage]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.max(
      0,
      Math.min(animatedPercentage.value, 100),
    )}%` as `${number}%`,
  }));

  const speedLabel = useMemo(() => {
    if (!progress) {
      return t('common:progress.imagesPerSecond', { value: 0 });
    }

    return t('common:progress.imagesPerSecond', {
      value: progress.throughput.toFixed(2),
    });
  }, [progress, t]);

  const handleCancel = () => {
    setConfirmingCancel(true);
    Alert.alert(
      t('common:progress.cancel.title'),
      progress
        ? t('common:progress.cancel.message', {
            completed: progress.completed,
            total: progress.total,
          })
        : t('common:progress.cancel.emptyMessage'),
      [
        {
          text: t('common:progress.cancel.keep'),
          style: 'cancel',
          onPress: () => setConfirmingCancel(false),
        },
        {
          text: t('common:progress.cancel.stop'),
          style: 'destructive',
          onPress: () => {
            setConfirmingCancel(false);
            onCancel();
          },
        },
      ],
    );
  };

  return (
    <MotionModal
      visible={visible}
      backdropColor={theme.colors.viewerBackdrop}
      containerStyle={styles.modalContainer}
      contentStyle={styles.card}
    >
      <View style={styles.thumbnailWrap}>
        {currentImage ? (
          <Image
            source={{ uri: currentImage.thumbnailUri ?? currentImage.uri }}
            style={styles.thumbnail}
          />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
            <Feather name="image" size={24} color={theme.colors.primary} />
          </View>
        )}
      </View>

      <View style={styles.animationWrap}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>

      <AppText variant="bodyLarge" style={styles.currentText}>
        {progress
          ? t('common:progress.current', {
              current: progress.completed + 1,
              total: progress.total,
            })
          : t('common:progress.preparing')}
      </AppText>

      <AppText
        variant="headlineLarge"
        color={theme.colors.primary}
        style={styles.percentText}
      >
        {t('common:progress.complete', { percentage })}
      </AppText>

      <AppText
        variant="captionLarge"
        color={theme.colors.gray600}
        style={styles.speedText}
      >
        {speedLabel}
      </AppText>

      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, progressStyle]} />
      </View>

      <PrimaryButton
        label={
          confirmingCancel
            ? t('common:progress.cancel.cancelling')
            : t('common:progress.cancel.action')
        }
        icon="x-circle"
        variant="secondary"
        onPress={handleCancel}
        style={styles.cancelButton}
        disabled={confirmingCancel}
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
    maxWidth: 340,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surfaceRaised,
    padding: theme.spacing.xl,
    ...theme.shadows.level5,
  },
  thumbnailWrap: {
    position: 'absolute',
    top: theme.spacing.md,
    right: theme.spacing.md,
    zIndex: 2,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  thumbnailPlaceholder: {
    backgroundColor: theme.colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  animationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
  },
  currentText: {
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
  percentText: {
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  speedText: {
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  progressTrack: {
    marginTop: theme.spacing.lg,
    height: 6,
    borderRadius: theme.radius.circular,
    backgroundColor: theme.colors.gray200,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  cancelButton: {
    marginTop: theme.spacing.lg,
    minHeight: 48,
    borderRadius: theme.radius.md,
  },
});
