import React from 'react';
import {
  Text,
  type ColorValue,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { theme } from '../../theme';

type Variant = Exclude<keyof typeof theme.typography, 'fontFamily'>;

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: ColorValue;
  style?: TextStyle | TextStyle[];
}

export const AppText: React.FC<AppTextProps> = ({
  variant = 'bodyMedium',
  color = theme.colors.textPrimary,
  style,
  children,
  ...rest
}) => {
  return (
    <Text
      {...rest}
      style={[
        theme.typography[variant],
        {
          color,
        },
        style,
      ]}
      allowFontScaling
      maxFontSizeMultiplier={1.8}
    >
      {children}
    </Text>
  );
};
