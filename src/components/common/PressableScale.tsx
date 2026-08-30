import React from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { getSpringConfig, motionDistance } from '../../motion/motion';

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
      opacity: interpolate(pressed.value, [0, 1], [1, 0.94]),
      transform: [
        {
          scale: interpolate(pressed.value, [0, 1], [1, pressedScale]),
        },
        {
          translateY: interpolate(pressed.value, [0, 1], [0, motionDistance.press]),
        },
      ],
    };
  });

  return (
    <Animated.View style={[containerStyle, animatedStyle]}>
      <Pressable
        {...rest}
        onPressIn={event => {
          pressed.value = withSpring(1, {
            ...getSpringConfig('interaction', 3.2),
            reduceMotion: ReduceMotion.System,
          });
          onPressIn?.(event);
        }}
        onPressOut={event => {
          pressed.value = withSpring(0, {
            ...getSpringConfig('interaction', -2.2),
            reduceMotion: ReduceMotion.System,
          });
          onPressOut?.(event);
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};
