import React from 'react';
import { StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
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

  return (
    <PressableScale
      onPress={() => onPress(conversion.id)}
      style={[
        styles.card,
        {
          borderColor: selected ? theme.colors.primary : theme.colors.gray200,
          backgroundColor: selected
            ? theme.colors.primarySubtle
            : theme.colors.white,
          transform: [{ scale: selected ? 1.03 : 1 }],
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[styles.iconCircle, { backgroundColor: `${targetColor}1A` }]}
        >
          <Feather name={preset.icon} size={20} color={targetColor} />
        </View>
        <View
          style={[styles.outputPill, { backgroundColor: `${targetColor}20` }]}
        >
          <AppText variant="captionSmall" color={targetColor}>
            {FORMAT_LABELS[conversion.target]}
          </AppText>
        </View>
      </View>

      <View>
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
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 190,
    minHeight: 156,
    borderRadius: theme.radius.lg,
    borderWidth: 2,
    padding: theme.spacing.md,
    marginRight: theme.spacing.sm,
    justifyContent: 'space-between',
    ...theme.shadows.level2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outputPill: {
    borderRadius: theme.radius.circular,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  title: {
    marginTop: theme.spacing.xs,
  },
  subtitle: {
    marginTop: 4,
  },
});
