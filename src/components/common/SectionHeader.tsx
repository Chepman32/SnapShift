import React from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '../../theme';
import { AppText } from './AppText';

interface SectionHeaderProps {
  title: string;
  right?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, right }) => {
  return (
    <View style={styles.container}>
      <AppText variant="captionLarge" color={theme.colors.gray600} style={styles.title}>
        {title.toUpperCase()}
      </AppText>
      {right}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  title: {
    letterSpacing: 0.5,
  },
});
