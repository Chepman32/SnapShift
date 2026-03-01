import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  StyleSheet,
  View,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import type { ConversionProgress, SelectedImage } from '../../types/image';
import { AppText } from '../common/AppText';
import { PrimaryButton } from '../common/PrimaryButton';

interface ConversionProgressModalProps {
  visible: boolean;
  progress?: ConversionProgress;
  currentImage?: SelectedImage;
  onCancel: () => void;
}

export const ConversionProgressModal: React.FC<ConversionProgressModalProps> = ({
  visible,
  progress,
  currentImage,
  onCancel,
}) => {
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const percentage = progress?.percentage ?? 0;

  const speedLabel = useMemo(() => {
    if (!progress) {
      return '0 images/sec';
    }

    return `${progress.throughput.toFixed(2)} images/sec`;
  }, [progress]);

  const handleCancel = () => {
    setConfirmingCancel(true);
    Alert.alert(
      'Cancel Conversion?',
      progress
        ? `${progress.completed} of ${progress.total} images have been processed. Progress will be lost.`
        : 'Stop this conversion?',
      [
        {
          text: 'Keep Converting',
          style: 'cancel',
          onPress: () => setConfirmingCancel(false),
        },
        {
          text: 'Stop',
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
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.thumbnailWrap}>
            {currentImage ? (
              <Image source={{ uri: currentImage.thumbnailUri ?? currentImage.uri }} style={styles.thumbnail} />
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
              ? `Converting image ${progress.completed + 1} of ${progress.total}`
              : 'Preparing conversion...'}
          </AppText>

          <AppText variant="headlineLarge" color={theme.colors.primary} style={styles.percentText}>
            {percentage}% Complete
          </AppText>

          <AppText variant="captionLarge" color={theme.colors.gray600} style={styles.speedText}>
            {speedLabel}
          </AppText>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${percentage}%` }]} />
          </View>

          <PrimaryButton
            label={confirmingCancel ? 'Cancelling...' : 'Cancel Conversion'}
            icon="x-circle"
            variant="secondary"
            onPress={handleCancel}
            style={styles.cancelButton}
            disabled={confirmingCancel}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.white,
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
    height: 44,
    borderRadius: theme.radius.md,
  },
});
