import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Feather from 'react-native-vector-icons/Feather';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { AppText } from '../components/common/AppText';
import { PressableScale } from '../components/common/PressableScale';
import { HomeScreen } from '../screens/HomeScreen/HomeScreen';
import { HistoryScreen } from '../screens/HistoryScreen/HistoryScreen';
import { SettingsScreen } from '../screens/SettingsScreen/SettingsScreen';
import { useTranslation } from 'react-i18next';
import { getSpringConfig, resolveTabTarget } from '../motion/motion';

type TabId = 'home' | 'history' | 'settings';

const tabs: { id: TabId; labelKey: string; icon: string }[] = [
  { id: 'home', labelKey: 'common:tabs.home', icon: 'zap' },
  { id: 'history', labelKey: 'common:tabs.history', icon: 'clock' },
  { id: 'settings', labelKey: 'common:tabs.settings', icon: 'settings' },
];

interface TabSceneProps {
  index: number;
  pagePosition: SharedValue<number>;
  children: React.ReactNode;
}

const TabScene: React.FC<TabSceneProps> = ({
  index,
  pagePosition,
  children,
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    const distance = Math.abs(pagePosition.value - index);
    const parallax = pagePosition.value - index;

    return {
      opacity: interpolate(
        distance,
        [0, 0.8, 1.2],
        [1, 0.94, 0.82],
        Extrapolation.CLAMP,
      ),
      transform: [
        {
          scale: interpolate(distance, [0, 1], [1, 0.965], Extrapolation.CLAMP),
        },
        {
          translateX: interpolate(
            parallax,
            [-1, 0, 1],
            [18, 0, -18],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  return (
    <Animated.View
      testID={`tab-scene-${index}`}
      style={[styles.screen, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
};

interface TabButtonProps {
  icon: string;
  index: number;
  label: string;
  selected: boolean;
  onPress: (index: number) => void;
}

const TabButton: React.FC<TabButtonProps> = ({
  icon,
  index,
  label,
  selected,
  onPress,
}) => {
  const selection = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    selection.value = withSpring(selected ? 1 : 0, {
      ...getSpringConfig('interaction', selected ? 2.4 : -1.4),
      reduceMotion: ReduceMotion.System,
    });
  }, [selected, selection]);

  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(selection.value, [0, 1], [0.72, 1]),
    transform: [
      { scale: interpolate(selection.value, [0, 1], [0.9, 1.06]) },
      { translateY: interpolate(selection.value, [0, 1], [1, -1.5]) },
    ],
  }));

  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      containerStyle={styles.tabItem}
      onPress={() => onPress(index)}
      pressedScale={0.91}
      style={styles.tabButton}
    >
      <Animated.View style={[styles.tabContent, contentStyle]}>
        <Feather
          name={icon}
          size={20}
          color={selected ? theme.colors.primary : theme.colors.gray600}
        />
        <AppText
          variant="captionSmall"
          color={selected ? theme.colors.primary : theme.colors.gray600}
        >
          {label}
        </AppText>
      </Animated.View>
    </PressableScale>
  );
};

export const RootNavigation: React.FC = () => {
  const { t } = useTranslation(['common']);
  const insets = useSafeAreaInsets();
  const tabBarBottomInset =
    insets.bottom > 0 ? insets.bottom : theme.spacing.sm;
  const tabBarHeight = 64 + tabBarBottomInset;
  const [activeIndex, setActiveIndex] = useState(0);
  const [pageWidth, setPageWidth] = useState(
    () => Dimensions.get('window').width,
  );
  const pagePosition = useSharedValue(0);
  const gestureStart = useSharedValue(0);

  const handleViewportLayout = useCallback((event: LayoutChangeEvent) => {
    const measuredWidth = event.nativeEvent.layout.width;
    if (measuredWidth > 0) {
      setPageWidth(current =>
        Math.abs(current - measuredWidth) < 0.5 ? current : measuredWidth,
      );
    }
  }, []);

  const setIndex = useCallback(
    (index: number, velocityX = 0) => {
      const clamped = Math.max(0, Math.min(index, tabs.length - 1));
      const pageVelocity =
        velocityX === 0 || pageWidth <= 0 ? 0 : -velocityX / pageWidth;
      setActiveIndex(clamped);
      pagePosition.value = withSpring(clamped, {
        ...getSpringConfig('navigation', pageVelocity),
        reduceMotion: ReduceMotion.System,
      });
    },
    [pagePosition, pageWidth],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-14, 14])
        .failOffsetY([-16, 16])
        .onBegin(() => {
          gestureStart.value = pagePosition.value;
        })
        .onUpdate(event => {
          const nextPosition =
            gestureStart.value - event.translationX / pageWidth;
          const lastIndex = tabs.length - 1;

          if (nextPosition < 0) {
            pagePosition.value = nextPosition * 0.18;
          } else if (nextPosition > lastIndex) {
            pagePosition.value = lastIndex + (nextPosition - lastIndex) * 0.18;
          } else {
            pagePosition.value = nextPosition;
          }
        })
        .onEnd(event => {
          const target = resolveTabTarget({
            activeIndex,
            translationX: event.translationX,
            velocityX: event.velocityX,
            pageWidth,
            pageCount: tabs.length,
          });
          runOnJS(setIndex)(target, event.velocityX);
        }),
    [activeIndex, gestureStart, pagePosition, pageWidth, setIndex],
  );

  const screensStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: -pagePosition.value * pageWidth }],
    };
  }, [pageWidth]);

  const indicatorStyle = useAnimatedStyle(() => {
    const tabWidth = pageWidth / tabs.length;
    return {
      transform: [{ translateX: pagePosition.value * tabWidth }],
      width: interpolate(
        Math.abs(pagePosition.value - Math.round(pagePosition.value)),
        [0, 0.5],
        [pageWidth / tabs.length - 16, pageWidth / tabs.length + 8],
        Extrapolation.CLAMP,
      ),
    };
  }, [pageWidth]);

  return (
    <View style={styles.container}>
      <GestureDetector gesture={pan}>
        <View
          testID="tab-viewport"
          style={styles.viewport}
          onLayout={handleViewportLayout}
        >
          <Animated.View
            testID="tab-page-rail"
            style={[
              styles.screensWrap,
              { width: pageWidth * tabs.length },
              screensStyle,
            ]}
          >
            <TabScene index={0} pagePosition={pagePosition}>
              <HomeScreen active={activeIndex === 0} />
            </TabScene>
            <TabScene index={1} pagePosition={pagePosition}>
              <HistoryScreen
                active={activeIndex === 1}
                onGoHome={() => setIndex(0)}
              />
            </TabScene>
            <TabScene index={2} pagePosition={pagePosition}>
              <SettingsScreen active={activeIndex === 2} />
            </TabScene>
          </Animated.View>
        </View>
      </GestureDetector>

      <View
        style={[
          styles.tabBar,
          { height: tabBarHeight, paddingBottom: tabBarBottomInset },
        ]}
      >
        <Animated.View style={[styles.indicator, indicatorStyle]} />
        {tabs.map((tab, index) => {
          const selected = activeIndex === index;
          const label = t(tab.labelKey);

          return (
            <TabButton
              key={tab.id}
              icon={tab.icon}
              index={index}
              label={label}
              selected={selected}
              onPress={setIndex}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  viewport: {
    flex: 1,
    overflow: 'hidden',
  },
  screensWrap: {
    flex: 1,
    flexDirection: 'row',
  },
  screen: {
    flex: 1,
  },
  tabBar: {
    backgroundColor: theme.colors.surfaceRaised,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: theme.spacing.xxs,
    ...theme.shadows.level3,
  },
  indicator: {
    position: 'absolute',
    top: 6,
    left: 8,
    height: 40,
    borderRadius: theme.radius.circular,
    backgroundColor: theme.colors.primarySubtle,
  },
  tabItem: {
    flex: 1,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  tabContent: {
    alignItems: 'center',
    rowGap: 4,
  },
});
