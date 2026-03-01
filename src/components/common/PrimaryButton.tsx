import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

interface PrimaryButtonProps {
  label: string;
  icon?: string;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  label,
  icon,
  disabled,
  loading,
  onPress,
  style,
  variant = 'primary',
}) => {
  const palette = {
    primary: {
      background: theme.colors.primary,
      text: theme.colors.white,
      border: theme.colors.primary,
    },
    secondary: {
      background: theme.colors.gray100,
      text: theme.colors.gray700,
      border: theme.colors.gray300,
    },
    ghost: {
      background: theme.colors.transparent,
      text: theme.colors.primary,
      border: theme.colors.primary,
    },
    danger: {
      background: theme.colors.error,
      text: theme.colors.white,
      border: theme.colors.error,
    },
  }[variant];

  const isDisabled = disabled || loading;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.container,
        {
          backgroundColor: isDisabled ? theme.colors.gray200 : palette.background,
          borderColor: isDisabled ? theme.colors.gray300 : palette.border,
        },
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={variant === 'secondary' ? theme.colors.gray700 : theme.colors.white} />
        ) : null}
        {!loading && icon ? (
          <Feather
            name={icon}
            size={18}
            color={isDisabled ? theme.colors.gray500 : palette.text}
            style={styles.icon}
          />
        ) : null}
        <AppText
          variant="titleMedium"
          color={isDisabled ? theme.colors.gray500 : palette.text}
          style={styles.label}
        >
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 56,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.level2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: theme.spacing.xs,
  },
  label: {
    textAlign: 'center',
  },
});
