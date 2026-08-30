import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import { PressableScale } from './PressableScale';

interface SearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  clearLabel?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder,
  clearLabel = 'Clear search',
}) => {
  return (
    <View style={styles.container}>
      <Feather name="search" size={18} color={theme.colors.gray500} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.gray500}
      />
      {value.length > 0 ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          hitSlop={8}
          onPress={() => onChangeText('')}
          style={styles.clearButton}
        >
          <Feather name="x-circle" size={18} color={theme.colors.gray500} />
        </PressableScale>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minHeight: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.gray100,
    paddingHorizontal: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  input: {
    flex: 1,
    marginLeft: theme.spacing.xs,
    ...theme.typography.bodyMedium,
    color: theme.colors.gray900,
  },
  clearButton: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
