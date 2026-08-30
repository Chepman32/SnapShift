import {
  defaultOnboardingState,
  normalizeOnboardingState,
  ONBOARDING_LAST_STEP,
  type OnboardingAnswers,
  type OnboardingState,
} from '../../onboarding/types';
import { readJson, removeKey, storageKeys, writeJson } from './mmkv';

export const readOnboardingState = (): OnboardingState => {
  const stored = readJson<unknown>(
    storageKeys.onboarding,
    defaultOnboardingState,
  );
  return normalizeOnboardingState(stored);
};

export const saveOnboardingProgress = (
  progress: Partial<OnboardingState>,
): OnboardingState => {
  const next = normalizeOnboardingState({
    ...readOnboardingState(),
    ...progress,
    completed: false,
  });
  writeJson(storageKeys.onboarding, next);
  return next;
};

export const completeOnboarding = (
  answers: OnboardingAnswers,
): OnboardingState => {
  const next = normalizeOnboardingState({
    ...answers,
    completed: true,
    currentStep: ONBOARDING_LAST_STEP,
    completedAt: new Date().toISOString(),
  });
  writeJson(storageKeys.onboarding, next);
  return next;
};

export const resetOnboarding = (): void => {
  removeKey(storageKeys.onboarding);
};
