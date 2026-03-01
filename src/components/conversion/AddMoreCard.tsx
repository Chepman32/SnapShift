import React from 'react';
import { StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import { AppText } from '../common/AppText';
import { PressableScale } from '../common/PressableScale';

interface AddMoreCardProps {
  onPress: () => void;
}

export const AddMoreCard: React.FC<AddMoreCardProps> = ({ onPress }) => {
  return (
    <PressableScale onPress={onPress} style={styles.card}>
      <View style={styles.content}>
        <Feather name="plus-circle" size={32} color={theme.colors.gray500} />
        <AppText variant="bodySmall" color={theme.colors.gray700} style={styles.label}>
          Add More
        </AppText>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.gray300,
    backgroundColor: theme.colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: theme.spacing.xs,
  },
});
