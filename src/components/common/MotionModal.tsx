import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  type ModalProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  getSpringConfig,
  motionDistance,
  motionTiming,
  shouldDismissModal,
} from '../../motion/motion';
import { theme } from '../../theme';

type MotionModalPresentation = 'card' | 'fullScreen';

interface MotionModalProps
  extends Omit<
    ModalProps,
    'animationType' | 'children' | 'onRequestClose' | 'transparent' | 'visible'
  > {
  visible: boolean;
  children: React.ReactNode;
  onRequestClose?: () => void;
  presentation?: MotionModalPresentation;
  dismissOnBackdrop?: boolean;
  swipeToDismiss?: boolean;
  backdropColor?: string;
  containerStyle?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  overlayTestID?: string;
  contentTestID?: string;
}

export const MotionModal: React.FC<MotionModalProps> = ({
  visible,
  children,
  presentation = 'card',
  dismissOnBackdrop = false,
  swipeToDismiss = false,
  backdropColor = theme.colors.modalBackdrop,
  containerStyle,
  contentStyle,
  overlayTestID,
  contentTestID,
  onRequestClose,
  statusBarTranslucent = true,
  ...modalProps
}) => {
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);
  const dragY = useSharedValue(0);
  const requestClose = useCallback(() => {
    onRequestClose?.();
  }, [onRequestClose]);

  useEffect(() => {
    if (visible && !mounted) {
      setMounted(true);
      return;
    }

    if (!mounted) {
      return;
    }

    cancelAnimation(progress);
    cancelAnimation(dragY);

    if (visible) {
      progress.value = 0;
      dragY.value = 0;
      progress.value = withSpring(1, {
        ...getSpringConfig('modal', 1.8),
        reduceMotion: ReduceMotion.System,
      });
      return;
    }

    progress.value = withTiming(
      0,
      {
        duration: motionTiming.exit,
        reduceMotion: ReduceMotion.System,
      },
      finished => {
        if (finished) {
          runOnJS(setMounted)(false);
        }
      },
    );
  }, [dragY, mounted, progress, visible]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(swipeToDismiss && Boolean(onRequestClose))
        .activeOffsetY([8, 9999])
        .failOffsetX([-28, 28])
        .onUpdate(event => {
          dragY.value =
            event.translationY > 0
              ? event.translationY
              : event.translationY * 0.08;
        })
        .onEnd(event => {
          if (shouldDismissModal(event)) {
            dragY.value = withSpring(520, {
              ...getSpringConfig('modal', event.velocityY),
              reduceMotion: ReduceMotion.System,
            });
            runOnJS(requestClose)();
            return;
          }

          dragY.value = withSpring(0, {
            ...getSpringConfig('modal', event.velocityY),
            reduceMotion: ReduceMotion.System,
          });
        }),
    [dragY, onRequestClose, requestClose, swipeToDismiss],
  );

  const backdropMotionStyle = useAnimatedStyle(() => {
    const reveal = interpolate(
      progress.value,
      [0, 1],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const dragFade = interpolate(
      dragY.value,
      [0, 420],
      [1, 0.15],
      Extrapolation.CLAMP,
    );
    return { opacity: reveal * dragFade };
  });

  const contentMotionStyle = useAnimatedStyle(() => {
    const enteringScale = presentation === 'fullScreen' ? 1.035 : 0.86;
    const entryY =
      presentation === 'fullScreen' ? 22 : motionDistance.modalEntry;
    const reveal = interpolate(
      progress.value,
      [0, 1],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const baseScale = interpolate(
      progress.value,
      [0, 1],
      [enteringScale, 1],
      Extrapolation.CLAMP,
    );
    const dragScale = interpolate(
      dragY.value,
      [0, 420],
      [1, 0.9],
      Extrapolation.CLAMP,
    );
    const rotation = interpolate(
      dragY.value,
      [0, 420],
      [0, 1.25],
      Extrapolation.CLAMP,
    );

    return {
      opacity: reveal,
      transform: [
        {
          translateY:
            interpolate(
              progress.value,
              [0, 1],
              [entryY, 0],
              Extrapolation.CLAMP,
            ) + dragY.value,
        },
        { scale: baseScale * dragScale },
        { rotateZ: `${rotation}deg` },
      ],
    };
  }, [presentation]);

  if (!mounted) {
    return null;
  }

  return (
    <Modal
      {...modalProps}
      transparent
      visible
      animationType="none"
      statusBarTranslucent={statusBarTranslucent}
      onRequestClose={requestClose}
    >
      <View
        style={[
          styles.container,
          presentation === 'fullScreen'
            ? styles.fullScreenContainer
            : styles.cardContainer,
          containerStyle,
        ]}
      >
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.backdrop,
            { backgroundColor: backdropColor },
            backdropMotionStyle,
          ]}
        >
          <Pressable
            testID={overlayTestID}
            accessibilityRole={dismissOnBackdrop ? 'button' : undefined}
            accessibilityLabel={dismissOnBackdrop ? 'Dismiss modal' : undefined}
            disabled={!dismissOnBackdrop}
            onPress={dismissOnBackdrop ? requestClose : undefined}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <GestureDetector gesture={panGesture}>
          <Animated.View
            testID={contentTestID}
            accessibilityViewIsModal
            style={[
              presentation === 'fullScreen'
                ? styles.fullScreenContent
                : styles.cardContent,
              contentStyle,
              contentMotionStyle,
            ]}
          >
            {children}
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  cardContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreenContainer: {
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  cardContent: {
    maxWidth: '100%',
  },
  fullScreenContent: {
    flex: 1,
    width: '100%',
  },
});
