import type { QualityLevel } from '../types/image';

export const ONBOARDING_LAST_STEP = 3;

export const onboardingGoals = [
  'storage',
  'sharing',
  'compatibility',
  'batch',
  'general',
] as const;

export type OnboardingGoal = (typeof onboardingGoals)[number];

export interface OnboardingAnswers {
  goal: OnboardingGoal;
  quality: QualityLevel;
}

export interface OnboardingState {
  completed: boolean;
  currentStep: number;
  goal?: OnboardingGoal;
  quality: QualityLevel;
  completedAt?: string;
}

export const defaultOnboardingState: OnboardingState = {
  completed: false,
  currentStep: 0,
  quality: 'high',
};

const qualityLevels: QualityLevel[] = ['low', 'medium', 'high', 'maximum'];

export const normalizeOnboardingState = (value: unknown): OnboardingState => {
  if (!value || typeof value !== 'object') {
    return { ...defaultOnboardingState };
  }

  const candidate = value as Record<string, unknown>;
  const completed = candidate.completed === true;
  const rawStep =
    typeof candidate.currentStep === 'number' ? candidate.currentStep : 0;
  const currentStep = completed
    ? ONBOARDING_LAST_STEP
    : Math.max(0, Math.min(Math.round(rawStep), ONBOARDING_LAST_STEP));
  const quality = qualityLevels.includes(candidate.quality as QualityLevel)
    ? (candidate.quality as QualityLevel)
    : defaultOnboardingState.quality;
  const goal = onboardingGoals.includes(candidate.goal as OnboardingGoal)
    ? (candidate.goal as OnboardingGoal)
    : undefined;
  const completedAt =
    typeof candidate.completedAt === 'string'
      ? candidate.completedAt
      : undefined;

  return {
    completed,
    currentStep,
    ...(goal ? { goal } : {}),
    quality,
    ...(completedAt ? { completedAt } : {}),
  };
};
