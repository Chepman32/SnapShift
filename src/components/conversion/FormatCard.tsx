import React from 'react';
import { StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import type { FormatConversion } from '../../types/image';
import { FORMAT_ICON, FORMAT_LABELS } from '../../utils/formats';
import { PressableScale } from '../common/PressableScale';
import { AppText } from '../common/AppText';

interface FormatCardProps {
  conversion: FormatConversion;
  selected: boolean;
  onPress: (id: string) => void;
}

export const FormatCard: React.FC<FormatCardProps> = ({ conversion, selected, onPress }) => {
  const sourceColor = theme.formatColors[conversion.source];
  const targetColor = theme.formatColors[conversion.target];

  return (
    <PressableScale
      onPress={() => onPress(conversion.id)}
      style={[
        styles.card,
        {
          borderColor: selected ? theme.colors.primary : theme.colors.gray200,
          backgroundColor: selected ? theme.colors.primarySubtle : theme.colors.white,
          transform: [{ scale: selected ? 1.03 : 1 }],
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconCircle, { backgroundColor: `${sourceColor}1A` }]}>
          <Feather name={FORMAT_ICON[conversion.source]} size={20} color={`${sourceColor}AA`} />
        </View>
        <Feather name="arrow-right" size={20} color={theme.colors.gray500} />
        <View style={[styles.iconCircle, { backgroundColor: `${targetColor}26` }]}>
          <Feather name={FORMAT_ICON[conversion.target]} size={20} color={targetColor} />
        </View>
      </View>
      <AppText variant="captionLarge" color={theme.colors.gray700} style={styles.label}>
        {FORMAT_LABELS[conversion.source]} → {FORMAT_LABELS[conversion.target]}
      </AppText>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 160,
    height: 108,
    borderRadius: theme.radius.lg,
    borderWidth: 2,
    padding: theme.spacing.sm,
    marginRight: theme.spacing.sm,
    justifyContent: 'space-between',
    ...theme.shadows.level2,
  },
  topRow: {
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
  label: {
    textAlign: 'center',
  },
});
