import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Animated, {
  FadeIn,
  FadeOut,
  interpolate,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';
import { theme } from '../../theme';
import { getSpringConfig } from '../../motion/motion';
import type { SelectedImage } from '../../types/image';
import { formatBytes } from '../../utils/formatters';
import { FORMAT_LABELS } from '../../utils/formats';
import { AppText } from '../common/AppText';
import { PressableScale } from '../common/PressableScale';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation(['home']);
  const selection = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    selection.value = withSpring(selected ? 1 : 0, {
      ...getSpringConfig('interaction', selected ? 2.2 : -1.2),
      reduceMotion: ReduceMotion.System,
    });
  }, [selected, selection]);

  const selectionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(selection.value, [0, 1], [1, 1.018]) }],
  }));

  const checkboxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(selection.value, [0, 1], [1, 1.08]) }],
  }));

  const cardLayout = LinearTransition.springify()
    .damping(24)
    .stiffness(180)
    .reduceMotion(ReduceMotion.System);

  return (
    <Animated.View
      entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)}
      layout={cardLayout}
      style={[styles.wrapper, selectionStyle]}
    >
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={image.fileName}
        accessibilityState={selectable ? { selected: Boolean(selected) } : undefined}
        onPress={selectable ? onToggleSelect : onPress}
        onLongPress={onLongPress}
        style={[styles.card, selected && styles.selectedCard]}
      >
        <Image
          source={{ uri: image.thumbnailUri ?? image.uri }}
          style={styles.image}
        />

        {selectable ? (
          <View style={styles.checkboxWrap}>
            <Animated.View
              style={[
                styles.checkbox,
                selected && styles.checkboxSelected,
                checkboxStyle,
              ]}
            >
              {selected ? (
                <Animated.View
                  entering={ZoomIn.springify()
                    .damping(18)
                    .stiffness(300)
                    .reduceMotion(ReduceMotion.System)}
                  exiting={ZoomOut.duration(100).reduceMotion(
                    ReduceMotion.System,
                  )}
                >
                  <Feather name="check" size={16} color={theme.colors.white} />
                </Animated.View>
              ) : null}
            </Animated.View>
          </View>
        ) : null}

        <View style={styles.badgeWrap}>
          <View
            style={[
              styles.badge,
              { backgroundColor: `${theme.formatColors[image.format]}E6` },
            ]}
          >
            <AppText
              variant="captionSmall"
              color={theme.colors.white}
              style={styles.badgeText}
            >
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
      <View style={styles.removeWrap} pointerEvents="box-none">
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('home:removeImage', { name: image.fileName })}
          hitSlop={6}
          onPress={onRemove}
          style={styles.removeButton}
        >
          <Feather name="x" size={16} color={theme.colors.white} />
        </PressableScale>
      </View>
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
    backgroundColor: theme.colors.surfaceRaised,
    ...theme.shadows.level2,
  },
  selectedCard: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySubtle,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  removeWrap: {
    position: 'absolute',
    top: theme.spacing.xs,
    left: theme.spacing.xs,
    zIndex: 3,
  },
  removeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.imageControl,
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
    backgroundColor: theme.colors.whiteSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: theme.colors.primaryDark,
    backgroundColor: theme.colors.primary,
  },
});
