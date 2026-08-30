import React from 'react';
import { StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import { AppText } from './AppText';
import { PrimaryButton } from './PrimaryButton';

interface EmptyStateProps {
  icon: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  onPressCta?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  subtitle,
  ctaLabel,
  onPressCta,
}) => {
  return (
    <View style={styles.container}>
      <Feather name={icon} size={64} color={theme.colors.gray300} />
      <AppText variant="headlineMedium" style={styles.title}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="bodyMedium" color={theme.colors.gray600} style={styles.subtitle}>
          {subtitle}
        </AppText>
      ) : null}
      {ctaLabel && onPressCta ? (
        <PrimaryButton
          label={ctaLabel}
          onPress={onPressCta}
          style={styles.button}
          icon="arrow-right"
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xxl,
  },
  title: {
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  button: {
    alignSelf: 'center',
    marginTop: theme.spacing.lg,
    width: 220,
  },
});
