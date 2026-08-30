import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { theme } from '../../theme';
import { motionTiming } from '../../motion/motion';
import type { FormatConversion } from '../../types/image';
import { FORMAT_LABELS, getConversionPresetMeta } from '../../utils/formats';
import { PressableScale } from '../common/PressableScale';
import { AppText } from '../common/AppText';
import { useTranslation } from 'react-i18next';

interface FormatCardProps {
  conversion: FormatConversion;
  selected: boolean;
  onPress: (id: string) => void;
}

export const FormatCard: React.FC<FormatCardProps> = ({
  conversion,
  selected,
  onPress,
}) => {
  const { t } = useTranslation(['home']);
  const preset = getConversionPresetMeta(conversion.id);
  const targetColor = theme.formatColors[conversion.target];
  const selection = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    selection.value = withTiming(selected ? 1 : 0, {
      duration: motionTiming.quick,
      reduceMotion: ReduceMotion.System,
    });
  }, [selected, selection]);

  const selectionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(selection.value, [0, 1], [1, 0.995]) }],
  }));

  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityLabel={t(preset.titleKey)}
      accessibilityState={{ selected }}
      onPress={() => onPress(conversion.id)}
      containerStyle={[
        styles.cardFrame,
        selected && styles.cardFrameSelected,
        selectionStyle,
      ]}
      style={styles.card}
    >
      <View style={styles.formatMark}>
        <View
          style={[styles.outputPill, { backgroundColor: `${targetColor}20` }]}
        >
          <AppText variant="captionSmall" color={targetColor}>
            {FORMAT_LABELS[conversion.target]}
          </AppText>
        </View>
      </View>

      <View style={styles.copy}>
        <AppText variant="bodyMedium" style={styles.title}>
          {t(preset.titleKey)}
        </AppText>
        <AppText
          variant="captionLarge"
          color={theme.colors.gray600}
          style={styles.subtitle}
        >
          {t(preset.subtitleKey)}
        </AppText>
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <Feather name="check" size={14} color={theme.colors.white} /> : null}
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  cardFrame: {
    width: '100%',
    minHeight: 76,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceRaised,
  },
  cardFrameSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySubtle,
  },
  card: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  formatMark: {
    width: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outputPill: {
    borderRadius: theme.radius.circular,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: theme.spacing.sm,
  },
  title: {
    marginTop: theme.spacing.xs,
  },
  subtitle: {
    marginTop: 4,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
});
