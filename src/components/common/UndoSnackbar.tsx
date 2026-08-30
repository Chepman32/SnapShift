import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutDown,
  ReduceMotion,
} from 'react-native-reanimated';
import { theme } from '../../theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

interface UndoSnackbarProps {
  message: string;
  undoLabel: string;
  onUndo: () => void;
  onDismiss?: () => void;
  durationMs?: number;
}

export const UndoSnackbar: React.FC<UndoSnackbarProps> = ({
  message,
  undoLabel,
  onUndo,
  onDismiss,
  durationMs = 5000,
}) => {
  useEffect(() => {
    if (!onDismiss) {
      return;
    }
    const timeout = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timeout);
  }, [durationMs, onDismiss]);

  return (
    <Animated.View
      accessibilityRole="alert"
      entering={FadeInUp.duration(220).reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.duration(160).reduceMotion(ReduceMotion.System)}
      style={styles.snackbar}
    >
      <View style={styles.messageWrap}>
        <AppText variant="bodyMedium" color={theme.colors.white}>
          {message}
        </AppText>
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={undoLabel}
        onPress={onUndo}
        style={styles.undoButton}
      >
        <AppText variant="bodyMedium" color={theme.colors.primaryLight}>
          {undoLabel}
        </AppText>
      </PressableScale>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  snackbar: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    minHeight: 56,
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.xs,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.gray900,
    flexDirection: 'row',
    alignItems: 'center',
    ...theme.shadows.level4,
  },
  messageWrap: {
    flex: 1,
    minWidth: 0,
  },
  undoButton: {
    minWidth: 64,
    minHeight: 48,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
