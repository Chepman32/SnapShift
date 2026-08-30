import { normalizeOnboardingState } from '../src/onboarding/types';

describe('onboarding state', () => {
  it('keeps a valid in-progress profile', () => {
    expect(
      normalizeOnboardingState({
        completed: false,
        currentStep: 2,
        goal: 'sharing',
        quality: 'medium',
      }),
    ).toEqual({
      completed: false,
      currentStep: 2,
      goal: 'sharing',
      quality: 'medium',
    });
  });

  it('falls back safely from malformed persisted values', () => {
    expect(
      normalizeOnboardingState({
        completed: 'yes',
        currentStep: 99,
        goal: 'unknown',
        quality: 'ultra',
      }),
    ).toEqual({
      completed: false,
      currentStep: 3,
      quality: 'high',
    });
  });

  it('always resumes a completed profile at the final step', () => {
    expect(
      normalizeOnboardingState({
        completed: true,
        currentStep: 1,
        goal: 'storage',
        quality: 'low',
        completedAt: '2026-08-30T00:00:00.000Z',
      }),
    ).toMatchObject({
      completed: true,
      currentStep: 3,
      goal: 'storage',
      quality: 'low',
    });
  });
});
