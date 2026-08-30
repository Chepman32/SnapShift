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
  withTiming,
} from 'react-native-reanimated';
import { motionDistance, motionTiming } from '../../motion/motion';

interface PressableScaleProps extends PressableProps {
  children: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  pressedScale?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const PressableScale: React.FC<PressableScaleProps> = ({
  children,
  containerStyle,
  style,
  pressedScale = 0.96,
  onPressIn,
  onPressOut,
  accessibilityRole,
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
    <AnimatedPressable
      {...rest}
      accessibilityRole={
        accessibilityRole ?? (rest.onPress ? 'button' : undefined)
      }
      onPressIn={event => {
        pressed.value = withTiming(1, {
          duration: motionTiming.quick,
          reduceMotion: ReduceMotion.System,
        });
        onPressIn?.(event);
      }}
      onPressOut={event => {
        pressed.value = withTiming(0, {
          duration: motionTiming.quick,
          reduceMotion: ReduceMotion.System,
        });
        onPressOut?.(event);
      }}
      style={[containerStyle, style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
};
