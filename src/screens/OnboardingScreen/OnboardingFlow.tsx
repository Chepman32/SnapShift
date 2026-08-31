import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type { ColorValue } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { PressableScale } from '../../components/common/PressableScale';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { getSpringConfig } from '../../motion/motion';
import {
  ONBOARDING_LAST_STEP,
  type OnboardingAnswers,
  type OnboardingGoal,
  type OnboardingState,
} from '../../onboarding/types';
import { theme } from '../../theme';
import type { QualityLevel } from '../../types/image';

interface OnboardingFlowProps {
  initialState: OnboardingState;
  onProgress: (state: Partial<OnboardingState>) => void;
  onComplete: (answers: OnboardingAnswers) => void;
  onRequestNotificationPermission: () => Promise<boolean>;
}

interface ChoiceCardProps {
  title: string;
  detail: string;
  icon: string;
  color: ColorValue;
  selected: boolean;
  onPress: () => void;
}

interface PageProps {
  index: number;
  pagePosition: SharedValue<number>;
  width: number;
  children: React.ReactNode;
}

const goalOptions: Array<{
  value: Exclude<OnboardingGoal, 'general'>;
  icon: string;
  color: ColorValue;
}> = [
  { value: 'storage', icon: 'hard-drive', color: theme.colors.primary },
  { value: 'sharing', icon: 'send', color: theme.formatColors.webp },
  { value: 'compatibility', icon: 'repeat', color: theme.formatColors.heic },
  { value: 'batch', icon: 'grid', color: theme.formatColors.png },
];

const qualityOptions: Array<{
  value: QualityLevel;
  icon: string;
  color: string;
}> = [
  { value: 'low', icon: 'minimize-2', color: theme.formatColors.webp },
  { value: 'medium', icon: 'sliders', color: theme.colors.primary },
  { value: 'high', icon: 'aperture', color: theme.formatColors.png },
  { value: 'maximum', icon: 'maximize-2', color: theme.formatColors.heic },
];

const ChoiceCard: React.FC<ChoiceCardProps> = ({
  title,
  detail,
  icon,
  color,
  selected,
  onPress,
}) => {
  const selection = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    selection.value = withSpring(selected ? 1 : 0, {
      ...getSpringConfig('interaction', selected ? 2.2 : -1.2),
      reduceMotion: ReduceMotion.System,
    });
  }, [selected, selection]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(selection.value, [0, 1], [1, 1.018]) },
      { translateX: interpolate(selection.value, [0, 1], [0, 3]) },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.choiceCard,
        selected && styles.choiceCardSelected,
        animatedStyle,
      ]}
    >
      <PressableScale
        accessibilityRole="radio"
        accessibilityLabel={title}
        accessibilityState={{ selected }}
        onPress={onPress}
        pressedScale={0.985}
        style={styles.choicePressable}
      >
        <View
          style={[
            styles.choiceIcon,
            { backgroundColor: theme.colors.surfaceMuted },
          ]}
        >
          <Feather name={icon} size={21} color={color} />
        </View>
        <View style={styles.choiceText}>
          <AppText variant="bodyMedium">{title}</AppText>
          <AppText variant="captionLarge" color={theme.colors.gray600}>
            {detail}
          </AppText>
        </View>
        <View style={[styles.radio, selected && styles.radioSelected]}>
          {selected ? (
            <Feather name="check" size={14} color={theme.colors.white} />
          ) : null}
        </View>
      </PressableScale>
    </Animated.View>
  );
};

const OnboardingPage: React.FC<PageProps> = ({
  index,
  pagePosition,
  width,
  children,
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    const distance = Math.abs(pagePosition.value - index);
    return {
      opacity: interpolate(
        distance,
        [0, 0.75, 1],
        [1, 0.88, 0.35],
        Extrapolation.CLAMP,
      ),
      transform: [
        {
          scale: interpolate(distance, [0, 1], [1, 0.96], Extrapolation.CLAMP),
        },
        {
          translateX: interpolate(
            pagePosition.value - index,
            [-1, 0, 1],
            [-20, 0, 20],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  return (
    <Animated.View style={[styles.page, { width }, animatedStyle]}>
      {children}
    </Animated.View>
  );
};

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialState,
  onProgress,
  onComplete,
  onRequestNotificationPermission,
}) => {
  const { t } = useTranslation(['onboarding']);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const initialStep = initialState.completed
    ? 0
    : Math.min(initialState.currentStep, ONBOARDING_LAST_STEP);
  const [step, setStep] = useState(initialStep);
  const [goal, setGoal] = useState<OnboardingGoal | undefined>(
    initialState.goal,
  );
  const [quality, setQuality] = useState<QualityLevel>(initialState.quality);
  const pagePosition = useSharedValue(initialStep);

  useEffect(() => {
    pagePosition.value = withSpring(step, {
      ...getSpringConfig('navigation', step > pagePosition.value ? 1.2 : -1.2),
      reduceMotion: ReduceMotion.System,
    });
  }, [pagePosition, step]);

  const pagesStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -pagePosition.value * width }],
  }));
  const progressStyle = useAnimatedStyle(() => {
    const percentage = interpolate(
      pagePosition.value,
      [0, ONBOARDING_LAST_STEP],
      [100 / (ONBOARDING_LAST_STEP + 1), 100],
      Extrapolation.CLAMP,
    );
    return { width: `${percentage}%` as `${number}%` };
  });

  const persist = (
    nextStep: number,
    nextGoal = goal,
    nextQuality = quality,
  ) => {
    onProgress({
      completed: false,
      currentStep: nextStep,
      ...(nextGoal ? { goal: nextGoal } : {}),
      quality: nextQuality,
    });
  };

  const goTo = (nextStep: number) => {
    const clamped = Math.max(0, Math.min(nextStep, ONBOARDING_LAST_STEP));
    setStep(clamped);
    persist(clamped);
  };

  const chooseGoal = (nextGoal: OnboardingGoal) => {
    setGoal(nextGoal);
    persist(step, nextGoal, quality);
  };

  const chooseQuality = (nextQuality: QualityLevel) => {
    setQuality(nextQuality);
    persist(step, goal, nextQuality);
  };

  const finish = async (
    answers?: Partial<OnboardingAnswers>,
    requestNotificationPermission = false,
  ) => {
    if (requestNotificationPermission) {
      await Promise.resolve(onRequestNotificationPermission()).catch(
        () => false,
      );
    }

    onComplete({
      goal: answers?.goal ?? goal ?? 'general',
      quality: answers?.quality ?? quality,
    });
  };

  const recommendedPreset =
    goal === 'sharing' || goal === 'compatibility'
      ? t('onboarding:ready.compatible')
      : t('onboarding:ready.compact');
  const readyGoal = goal ?? 'general';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + theme.spacing.sm,
            paddingHorizontal: theme.spacing.lg,
          },
        ]}
      >
        <View style={styles.topAction}>
          {step > 0 ? (
            <PressableScale
              accessibilityLabel={t('onboarding:actions.back')}
              accessibilityRole="button"
              onPress={() => goTo(step - 1)}
              style={styles.roundAction}
            >
              <Feather
                name="arrow-left"
                size={19}
                color={theme.colors.gray700}
              />
            </PressableScale>
          ) : null}
        </View>

        <View testID="onboarding-progress-track" style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressStyle]} />
        </View>

        <View style={[styles.topAction, styles.topActionRight]}>
          {step < ONBOARDING_LAST_STEP ? (
            <PressableScale
              accessibilityLabel={t('onboarding:actions.skip')}
              accessibilityRole="button"
              onPress={() => finish({ goal: goal ?? 'general' })}
              style={styles.skipAction}
            >
              <AppText
                variant="captionLarge"
                color={theme.colors.gray600}
                numberOfLines={2}
                style={styles.skipLabel}
              >
                {t('onboarding:actions.skip')}
              </AppText>
            </PressableScale>
          ) : null}
        </View>
      </View>

      <View style={styles.viewport}>
        <Animated.View
          style={[
            styles.pages,
            { width: width * (ONBOARDING_LAST_STEP + 1) },
            pagesStyle,
          ]}
        >
          <OnboardingPage index={0} pagePosition={pagePosition} width={width}>
            <ScrollView
              contentContainerStyle={[
                styles.pageContent,
                { paddingBottom: insets.bottom + theme.spacing.lg },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.welcomeCopy}>
                <View style={styles.eyebrow}>
                  <Feather name="lock" size={13} color={theme.colors.primary} />
                  <AppText variant="captionSmall" color={theme.colors.primary}>
                    {t('onboarding:welcome.eyebrow')}
                  </AppText>
                </View>
                <AppText variant="displayMedium" style={styles.heroTitle}>
                  {t('onboarding:welcome.title')}
                </AppText>
                <AppText
                  variant="bodyMedium"
                  color={theme.colors.gray600}
                  style={styles.heroBody}
                >
                  {t('onboarding:welcome.subtitle')}
                </AppText>
              </View>

              <View style={styles.previewStage}>
                <View style={[styles.previewGhost, styles.previewGhostLeft]} />
                <View style={[styles.previewGhost, styles.previewGhostRight]} />
                <View style={styles.previewCard}>
                  <View style={styles.previewImage}>
                    <View style={styles.previewSun} />
                    <View style={styles.previewMountainBack} />
                    <View style={styles.previewMountainFront} />
                    <Feather
                      name="image"
                      size={26}
                      color={theme.colors.whiteSoft}
                    />
                  </View>
                  <AppText variant="captionLarge" color={theme.colors.gray600}>
                    {t('onboarding:welcome.example')}
                  </AppText>
                  <View style={styles.sizeRow}>
                    <AppText variant="titleMedium">
                      {t('onboarding:welcome.before')}
                    </AppText>
                    <Feather
                      name="arrow-right"
                      size={18}
                      color={theme.colors.primary}
                    />
                    <AppText variant="titleMedium" color={theme.colors.success}>
                      {t('onboarding:welcome.after')}
                    </AppText>
                  </View>
                  <View style={styles.exampleTrack}>
                    <View style={styles.exampleFill} />
                  </View>
                </View>
              </View>

              <View style={styles.bottomCopy}>
                <View style={styles.privacyRow}>
                  <Feather
                    name="shield"
                    size={17}
                    color={theme.colors.success}
                  />
                  <AppText variant="captionLarge" color={theme.colors.gray700}>
                    {t('onboarding:welcome.privacy')}
                  </AppText>
                </View>
                <PrimaryButton
                  label={t('onboarding:welcome.cta')}
                  icon="arrow-right"
                  onPress={() => goTo(1)}
                />
              </View>
            </ScrollView>
          </OnboardingPage>

          <OnboardingPage index={1} pagePosition={pagePosition} width={width}>
            <ScrollView
              contentContainerStyle={[
                styles.pageContent,
                { paddingBottom: insets.bottom + theme.spacing.lg },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View>
                <AppText variant="headlineLarge">
                  {t('onboarding:goal.title')}
                </AppText>
                <AppText
                  variant="bodyMedium"
                  color={theme.colors.gray600}
                  style={styles.stepSubtitle}
                >
                  {t('onboarding:goal.subtitle')}
                </AppText>
              </View>
              <View style={styles.choiceList}>
                {goalOptions.map(option => (
                  <ChoiceCard
                    key={option.value}
                    title={t(`onboarding:goal.options.${option.value}.title`)}
                    detail={t(`onboarding:goal.options.${option.value}.detail`)}
                    icon={option.icon}
                    color={option.color}
                    selected={goal === option.value}
                    onPress={() => chooseGoal(option.value)}
                  />
                ))}
              </View>
              <PrimaryButton
                label={t('onboarding:goal.cta')}
                icon="arrow-right"
                disabled={!goal}
                onPress={() => goTo(2)}
                style={styles.stepButton}
              />
            </ScrollView>
          </OnboardingPage>

          <OnboardingPage index={2} pagePosition={pagePosition} width={width}>
            <ScrollView
              contentContainerStyle={[
                styles.pageContent,
                { paddingBottom: insets.bottom + theme.spacing.lg },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View>
                <AppText variant="headlineLarge">
                  {t('onboarding:quality.title')}
                </AppText>
                <AppText
                  variant="bodyMedium"
                  color={theme.colors.gray600}
                  style={styles.stepSubtitle}
                >
                  {t('onboarding:quality.subtitle')}
                </AppText>
              </View>
              <View style={styles.choiceList}>
                {qualityOptions.map(option => (
                  <ChoiceCard
                    key={option.value}
                    title={t(
                      `onboarding:quality.options.${option.value}.title`,
                    )}
                    detail={t(
                      `onboarding:quality.options.${option.value}.detail`,
                    )}
                    icon={option.icon}
                    color={option.color}
                    selected={quality === option.value}
                    onPress={() => chooseQuality(option.value)}
                  />
                ))}
              </View>
              <PrimaryButton
                label={t('onboarding:quality.cta')}
                icon="arrow-right"
                onPress={() => goTo(3)}
                style={styles.stepButton}
              />
            </ScrollView>
          </OnboardingPage>

          <OnboardingPage index={3} pagePosition={pagePosition} width={width}>
            <ScrollView
              contentContainerStyle={[
                styles.pageContent,
                styles.readyContent,
                { paddingBottom: insets.bottom + theme.spacing.lg },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.readyIcon}>
                <Feather name="check" size={34} color={theme.colors.white} />
              </View>
              <AppText variant="headlineLarge" style={styles.readyTitle}>
                {t(`onboarding:ready.${readyGoal}.title`)}
              </AppText>
              <AppText
                variant="bodyMedium"
                color={theme.colors.gray600}
                style={styles.readySubtitle}
              >
                {t('onboarding:ready.subtitle', {
                  quality: t(
                    `onboarding:quality.options.${quality}.title`,
                  ).toLowerCase(),
                })}
              </AppText>

              <View style={styles.recommendationCard}>
                <View style={styles.recommendationIcon}>
                  <Feather name="zap" size={22} color={theme.colors.primary} />
                </View>
                <View style={styles.recommendationText}>
                  <AppText variant="captionLarge" color={theme.colors.gray600}>
                    {t('onboarding:ready.preset')}
                  </AppText>
                  <AppText variant="titleMedium">{recommendedPreset}</AppText>
                </View>
                <Feather
                  name="check-circle"
                  size={22}
                  color={theme.colors.success}
                />
              </View>

              <View style={styles.localCard}>
                <Feather
                  name="smartphone"
                  size={20}
                  color={theme.colors.success}
                />
                <AppText variant="bodySmall" color={theme.colors.gray700}>
                  {t('onboarding:ready.local')}
                </AppText>
              </View>

              <View style={styles.readySpacer} />
              <PrimaryButton
                label={t('onboarding:ready.cta')}
                icon="zap"
                onPress={() => finish(undefined, true)}
                style={styles.readyButton}
              />
            </ScrollView>
          </OnboardingPage>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.background,
    zIndex: 2,
  },
  topAction: {
    width: 48,
    alignItems: 'flex-start',
  },
  topActionRight: {
    width: 96,
    alignItems: 'flex-end',
  },
  roundAction: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  skipAction: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
  },
  skipLabel: {
    textAlign: 'right',
  },
  progressTrack: {
    flex: 1,
    marginHorizontal: theme.spacing.sm,
    height: 5,
    borderRadius: theme.radius.circular,
    backgroundColor: theme.colors.gray200,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: theme.radius.circular,
    backgroundColor: theme.colors.primary,
  },
  viewport: {
    flex: 1,
    overflow: 'hidden',
  },
  pages: {
    flex: 1,
    flexDirection: 'row',
  },
  page: {
    flex: 1,
  },
  pageContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
  },
  welcomeCopy: {
    alignItems: 'center',
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
    borderRadius: theme.radius.circular,
    backgroundColor: theme.colors.primarySubtle,
  },
  heroTitle: {
    marginTop: theme.spacing.lg,
    textAlign: 'center',
  },
  heroBody: {
    marginTop: theme.spacing.sm,
    maxWidth: 340,
    textAlign: 'center',
  },
  previewStage: {
    height: 280,
    marginTop: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewGhost: {
    position: 'absolute',
    width: 232,
    height: 194,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.primaryLight,
    opacity: 0.12,
  },
  previewGhostLeft: {
    transform: [{ rotateZ: '-8deg' }, { translateX: -14 }],
  },
  previewGhostRight: {
    transform: [{ rotateZ: '8deg' }, { translateX: 14 }],
  },
  previewCard: {
    width: 248,
    minHeight: 220,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surfaceRaised,
    padding: theme.spacing.md,
    rowGap: theme.spacing.sm,
    ...theme.shadows.level4,
  },
  previewImage: {
    height: 108,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewSun: {
    position: 'absolute',
    top: 17,
    right: 24,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.previewSun,
  },
  previewMountainBack: {
    position: 'absolute',
    left: -18,
    right: 62,
    bottom: -62,
    height: 132,
    backgroundColor: theme.colors.previewMountainBack,
    transform: [{ rotateZ: '28deg' }],
  },
  previewMountainFront: {
    position: 'absolute',
    left: 80,
    right: -18,
    bottom: -60,
    height: 124,
    backgroundColor: theme.colors.previewMountainFront,
    transform: [{ rotateZ: '-30deg' }],
  },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exampleTrack: {
    height: 5,
    borderRadius: theme.radius.circular,
    backgroundColor: theme.colors.gray200,
    overflow: 'hidden',
  },
  exampleFill: {
    width: '25%',
    height: '100%',
    borderRadius: theme.radius.circular,
    backgroundColor: theme.colors.success,
  },
  bottomCopy: {
    marginTop: 'auto',
    rowGap: theme.spacing.md,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: theme.spacing.xs,
  },
  stepSubtitle: {
    marginTop: theme.spacing.xs,
    maxWidth: 340,
  },
  choiceList: {
    marginTop: theme.spacing.lg,
    rowGap: theme.spacing.sm,
  },
  choiceCard: {
    minHeight: 78,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceRaised,
    ...theme.shadows.level1,
  },
  choiceCardSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySubtle,
  },
  choicePressable: {
    minHeight: 78,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  choiceIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: {
    flex: 1,
    marginHorizontal: theme.spacing.sm,
    rowGap: 2,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.gray300,
    backgroundColor: theme.colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  stepButton: {
    marginTop: 'auto',
  },
  readyContent: {
    alignItems: 'center',
  },
  readyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.success,
    marginTop: theme.spacing.lg,
    ...theme.shadows.level3,
  },
  readyTitle: {
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
  readySubtitle: {
    textAlign: 'center',
    marginTop: theme.spacing.sm,
    maxWidth: 340,
  },
  recommendationCard: {
    width: '100%',
    marginTop: theme.spacing.xl,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    ...theme.shadows.level2,
  },
  recommendationIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendationText: {
    flex: 1,
    marginHorizontal: theme.spacing.sm,
    rowGap: 2,
  },
  localCard: {
    width: '100%',
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.successBackground,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: theme.spacing.xs,
  },
  readySpacer: {
    flex: 1,
    minHeight: theme.spacing.xl,
  },
  readyButton: {
    width: '100%',
  },
});
