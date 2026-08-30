import React from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { theme } from '../../theme';

interface PressableScaleProps extends PressableProps {
  children: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  pressedScale?: number;
}

export const PressableScale: React.FC<PressableScaleProps> = ({
  children,
  containerStyle,
  style,
  pressedScale = 0.96,
  onPressIn,
  onPressOut,
  ...rest
}) => {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: interpolate(pressed.value, [0, 1], [1, pressedScale]),
        },
      ],
    };
  });

  return (
    <Animated.View style={[containerStyle, animatedStyle]}>
      <Pressable
        {...rest}
        onPressIn={event => {
          pressed.value = withSpring(1, theme.spring.standard);
          onPressIn?.(event);
        }}
        onPressOut={event => {
          pressed.value = withSpring(0, theme.spring.gentle);
          onPressOut?.(event);
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};
