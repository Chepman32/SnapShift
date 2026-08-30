import React from 'react';
import { StyleSheet, Switch, View, type ColorValue } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

interface SettingRowProps {
  icon: string;
  iconColor?: ColorValue;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  toggleValue?: boolean;
  onToggle?: (value: boolean) => void;
  isLast?: boolean;
}

export const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  iconColor = theme.colors.primary,
  title,
  subtitle,
  value,
  onPress,
  toggleValue,
  onToggle,
  isLast,
}) => {
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      style={[styles.row, !isLast && styles.rowBorder]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={title}
      accessibilityState={
        typeof toggleValue === 'boolean' ? { checked: toggleValue } : undefined
      }
    >
      <View style={styles.left}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: theme.colors.surfaceMuted },
          ]}
        >
          <Feather name={icon} size={20} color={iconColor} />
        </View>
        <View style={styles.textWrap}>
          <AppText variant="bodyMedium">{title}</AppText>
          {subtitle ? (
            <AppText variant="captionLarge" color={theme.colors.gray600}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={styles.right}>
        {typeof toggleValue === 'boolean' && onToggle ? (
          <Switch
            accessibilityLabel={title}
            accessibilityRole="switch"
            value={toggleValue}
            onValueChange={onToggle}
            trackColor={{ false: theme.colors.gray300, true: theme.colors.primary }}
            thumbColor={theme.colors.white}
          />
        ) : null}

        {value ? (
          <AppText variant="captionLarge" color={theme.colors.gray600} style={styles.value}>
            {value}
          </AppText>
        ) : null}

        {onPress ? <Feather name="chevron-right" size={18} color={theme.colors.gray400} /> : null}
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  right: {
    marginLeft: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  value: {
    marginRight: theme.spacing.xs,
  },
});
