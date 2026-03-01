import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { theme } from '../../theme';
import type { SelectedImage } from '../../types/image';
import { formatBytes } from '../../utils/formatters';
import { FORMAT_LABELS } from '../../utils/formats';
import { AppText } from '../common/AppText';
import { PressableScale } from '../common/PressableScale';

interface ImageGridCardProps {
  image: SelectedImage;
  onPress: () => void;
  onLongPress: () => void;
  onRemove: () => void;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
}

export const ImageGridCard: React.FC<ImageGridCardProps> = ({
  image,
  onPress,
  onLongPress,
  onRemove,
  selectable,
  selected,
  onToggleSelect,
}) => {
  return (
    <Animated.View
      entering={FadeIn.springify().damping(20).stiffness(180)}
      exiting={FadeOut.duration(200)}
      style={styles.wrapper}
    >
      <PressableScale
        onPress={selectable ? onToggleSelect : onPress}
        onLongPress={onLongPress}
        style={[
          styles.card,
          selected && {
            borderWidth: 2,
            borderColor: theme.colors.primary,
            backgroundColor: theme.colors.primarySubtle,
          },
        ]}
      >
        <Image source={{ uri: image.thumbnailUri ?? image.uri }} style={styles.image} />

        <View style={styles.removeWrap}>
          <PressableScale onPress={onRemove} style={styles.removeButton}>
            <Feather name="x" size={16} color={theme.colors.white} />
          </PressableScale>
        </View>

        {selectable ? (
          <View style={styles.checkboxWrap}>
            <View
              style={[
                styles.checkbox,
                selected
                  ? {
                      backgroundColor: theme.colors.primary,
                      borderColor: theme.colors.primaryDark,
                    }
                  : undefined,
              ]}
            >
              {selected ? <Feather name="check" size={16} color={theme.colors.white} /> : null}
            </View>
          </View>
        ) : null}

        <View style={styles.badgeWrap}>
          <View style={[styles.badge, { backgroundColor: `${theme.formatColors[image.format]}E6` }]}>
            <AppText variant="captionSmall" color={theme.colors.white} style={styles.badgeText}>
              {FORMAT_LABELS[image.format]}
            </AppText>
          </View>
        </View>

        <View style={styles.overlay}>
          <AppText variant="captionSmall" color={theme.colors.white}>
            {formatBytes(image.size)}
          </AppText>
        </View>
      </PressableScale>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  card: {
    aspectRatio: 1,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.white,
    ...theme.shadows.level2,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  removeWrap: {
    position: 'absolute',
    top: theme.spacing.xs,
    left: theme.spacing.xs,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeWrap: {
    position: 'absolute',
    top: theme.spacing.xs,
    right: theme.spacing.xs,
  },
  badge: {
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 3,
  },
  badgeText: {
    fontWeight: '600',
  },
  overlay: {
    position: 'absolute',
    left: theme.spacing.xs,
    right: theme.spacing.xs,
    bottom: theme.spacing.xs,
    paddingTop: 32,
    backgroundColor: 'transparent',
  },
  checkboxWrap: {
    position: 'absolute',
    top: theme.spacing.xs,
    left: theme.spacing.xs,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.colors.gray300,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
