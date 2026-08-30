import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';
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
  const contentLayout = LinearTransition.duration(160).reduceMotion(
    ReduceMotion.System,
  );

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      containerStyle={styles.motionContainer}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.container,
        {
          backgroundColor: isDisabled
            ? theme.colors.gray200
            : palette.background,
          borderColor: isDisabled ? theme.colors.gray300 : palette.border,
        },
        style,
      ]}
    >
      <Animated.View layout={contentLayout} style={styles.content}>
        {loading ? (
          <Animated.View
            entering={FadeIn.duration(140).reduceMotion(ReduceMotion.System)}
            exiting={FadeOut.duration(100).reduceMotion(ReduceMotion.System)}
            style={styles.loadingWrap}
          >
            <ActivityIndicator
              color={
                variant === 'secondary'
                  ? theme.colors.gray700
                  : theme.colors.white
              }
            />
          </Animated.View>
        ) : null}
        {!loading && icon ? (
          <Animated.View
            entering={FadeIn.duration(140).reduceMotion(ReduceMotion.System)}
            exiting={FadeOut.duration(100).reduceMotion(ReduceMotion.System)}
            style={styles.icon}
          >
            <Feather
              name={icon}
              size={18}
              color={isDisabled ? theme.colors.gray500 : palette.text}
            />
          </Animated.View>
        ) : null}
        <AppText
          variant="titleMedium"
          color={isDisabled ? theme.colors.gray500 : palette.text}
          style={styles.label}
        >
          {label}
        </AppText>
      </Animated.View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  motionContainer: {
    alignSelf: 'stretch',
  },
  container: {
    minHeight: 56,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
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
  loadingWrap: {
    marginRight: theme.spacing.xs,
  },
  label: {
    textAlign: 'center',
  },
});
