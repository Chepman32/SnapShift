import React, { useCallback, useMemo, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Feather from 'react-native-vector-icons/Feather';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { AppText } from '../components/common/AppText';
import { PressableScale } from '../components/common/PressableScale';
import { HomeScreen } from '../screens/HomeScreen/HomeScreen';
import { HistoryScreen } from '../screens/HistoryScreen/HistoryScreen';
import { SettingsScreen } from '../screens/SettingsScreen/SettingsScreen';

const { width: screenWidth } = Dimensions.get('window');

type TabId = 'home' | 'history' | 'settings';

const tabs: { id: TabId; label: string; icon: string }[] = [
  { id: 'home', label: 'Reduce', icon: 'zap' },
  { id: 'history', label: 'Batches', icon: 'clock' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const RootNavigation: React.FC = () => {
  const insets = useSafeAreaInsets();
  const tabBarBottomInset = insets.bottom > 0 ? insets.bottom : theme.spacing.sm;
  const tabBarHeight = 56 + tabBarBottomInset;
  const [activeIndex, setActiveIndex] = useState(0);
  const tabProgress = useSharedValue(0);
  const dragX = useSharedValue(0);

  const setIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, tabs.length - 1));
      setActiveIndex(clamped);
      tabProgress.value = withSpring(clamped, theme.spring.standard);
      dragX.value = withTiming(0, { duration: 250, easing: Easing.out(Easing.cubic) });
    },
    [dragX, tabProgress],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-14, 14])
        .failOffsetY([-16, 16])
        .onUpdate(event => {
          dragX.value = event.translationX;
        })
        .onEnd(event => {
          const shouldMoveRight = event.translationX > screenWidth * 0.3 || event.velocityX > 500;
          const shouldMoveLeft = event.translationX < -screenWidth * 0.3 || event.velocityX < -500;

          if (shouldMoveRight) {
            runOnJS(setIndex)(activeIndex - 1);
          } else if (shouldMoveLeft) {
            runOnJS(setIndex)(activeIndex + 1);
          } else {
            dragX.value = withSpring(0, theme.spring.gentle);
          }
        }),
    [activeIndex, dragX, setIndex],
  );

  const screensStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: -activeIndex * screenWidth + dragX.value }],
    };
  }, [activeIndex]);

  const indicatorStyle = useAnimatedStyle(() => {
    const tabWidth = screenWidth / tabs.length;
    return {
      transform: [{ translateX: tabProgress.value * tabWidth }],
    };
  });

  return (
    <View style={styles.container}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.screensWrap, screensStyle]}>
          <View style={styles.screen}>{<HomeScreen active={activeIndex === 0} />}</View>
          <View style={styles.screen}>{<HistoryScreen active={activeIndex === 1} onGoHome={() => setIndex(0)} />}</View>
          <View style={styles.screen}>{<SettingsScreen active={activeIndex === 2} />}</View>
        </Animated.View>
      </GestureDetector>

      <View style={[styles.tabBar, { height: tabBarHeight, paddingBottom: tabBarBottomInset }]}>
        <Animated.View style={[styles.indicator, indicatorStyle, { width: screenWidth / tabs.length - 16 }]} />
        {tabs.map((tab, index) => {
          const selected = activeIndex === index;

          return (
            <PressableScale
              key={tab.id}
              accessibilityLabel={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              containerStyle={styles.tabItem}
              onPress={() => setIndex(index)}
              style={styles.tabButton}
            >
              <View
                style={[
                  styles.tabContent,
                  selected ? styles.tabContentActive : styles.tabContentInactive,
                ]}
              >
                <Feather
                  name={tab.icon}
                  size={20}
                  color={selected ? theme.colors.primary : theme.colors.gray600}
                />
                <AppText
                  variant="captionSmall"
                  color={selected ? theme.colors.primary : theme.colors.gray600}
                >
                  {tab.label}
                </AppText>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.gray50,
  },
  screensWrap: {
    flex: 1,
    width: screenWidth * tabs.length,
    flexDirection: 'row',
  },
  screen: {
    width: screenWidth,
    flex: 1,
  },
  tabBar: {
    backgroundColor: theme.colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.gray200,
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
    height: 48,
  },
  tabContent: {
    alignItems: 'center',
    rowGap: 4,
  },
  tabContentActive: {
    transform: [{ scale: 1 }],
    opacity: 1,
  },
  tabContentInactive: {
    transform: [{ scale: 0.95 }],
    opacity: 0.85,
  },
});
