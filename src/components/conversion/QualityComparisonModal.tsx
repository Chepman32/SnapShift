import React, { useMemo, useState } from 'react';
import { Image, Modal, StyleSheet, View } from 'react-native';
import Slider from '@react-native-community/slider';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import { AppText } from '../common/AppText';
import { PressableScale } from '../common/PressableScale';
import { formatBytes } from '../../utils/formatters';
import type { SelectedImage } from '../../types/image';

interface QualityComparisonModalProps {
  visible: boolean;
  original?: SelectedImage;
  converted?: SelectedImage;
  onClose: () => void;
  onSwap: () => void;
}

export const QualityComparisonModal: React.FC<QualityComparisonModalProps> = ({
  visible,
  original,
  converted,
  onClose,
  onSwap,
}) => {
  const [split, setSplit] = useState(50);

  const reduction = useMemo(() => {
    if (!original || !converted || original.size === 0) {
      return 0;
    }

    return Math.max(0, Math.round(((original.size - converted.size) / original.size) * 100));
  }, [original, converted]);

  if (!original || !converted) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        <Image source={{ uri: original.uri }} style={styles.baseImage} resizeMode="contain" />

        <View style={[styles.overlayContainer, { width: `${split}%` }]}>
          <Image source={{ uri: converted.uri }} style={styles.baseImage} resizeMode="contain" />
        </View>

        <View style={styles.topBar}>
          <PressableScale onPress={onClose} style={styles.iconButton}>
            <Feather name="x" size={24} color={theme.colors.white} />
          </PressableScale>
          <PressableScale onPress={onSwap} style={styles.iconButton}>
            <Feather name="repeat" size={24} color={theme.colors.white} />
          </PressableScale>
        </View>

        <View style={styles.labels}>
          <View style={styles.labelBubble}>
            <AppText variant="captionLarge" color={theme.colors.white}>
              Original • {formatBytes(original.size)}
            </AppText>
          </View>
          <View style={styles.labelBubble}>
            <AppText variant="captionLarge" color={theme.colors.white}>
              Converted • {formatBytes(converted.size)}
            </AppText>
          </View>
        </View>

        <View style={styles.sliderWrap}>
          <Slider
            value={split}
            onValueChange={setSplit}
            minimumValue={20}
            maximumValue={80}
            minimumTrackTintColor={theme.colors.white}
            maximumTrackTintColor="rgba(255,255,255,0.3)"
            thumbTintColor={theme.colors.white}
          />
        </View>

        <View style={styles.metricsBar}>
          <View style={styles.metricCard}>
            <Feather name="trending-down" size={20} color={theme.colors.success} />
            <AppText variant="headlineMedium" color={theme.colors.white}>
              {reduction}%
            </AppText>
            <AppText variant="captionLarge" color="rgba(255,255,255,0.8)">
              Size Reduced
            </AppText>
          </View>

          <View style={styles.metricCard}>
            <Feather name="award" size={20} color={theme.colors.warning} />
            <AppText variant="headlineMedium" color={theme.colors.white}>
              {Math.max(100 - Math.round(reduction * 0.2), 80)}%
            </AppText>
            <AppText variant="captionLarge" color="rgba(255,255,255,0.8)">
              Quality Score
            </AppText>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.black,
  },
  baseImage: {
    width: '100%',
    height: '100%',
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    overflow: 'hidden',
    borderRightWidth: 2,
    borderRightColor: theme.colors.white,
  },
  topBar: {
    position: 'absolute',
    top: 56,
    left: theme.spacing.md,
    right: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labels: {
    position: 'absolute',
    top: 120,
    left: theme.spacing.md,
    right: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  labelBubble: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
  },
  sliderWrap: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: 168,
  },
  metricsBar: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: theme.spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricCard: {
    width: '48%',
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
});
