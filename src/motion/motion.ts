export type SpringPreset = 'interaction' | 'navigation' | 'modal' | 'gentle';

export interface MotionSpringConfig {
  damping: number;
  stiffness: number;
  mass: number;
  velocity: number;
  overshootClamping?: boolean;
  restDisplacementThreshold: number;
  restSpeedThreshold: number;
}

const springPresets: Record<SpringPreset, Omit<MotionSpringConfig, 'velocity'>> = {
  interaction: {
    damping: 20,
    stiffness: 320,
    mass: 0.72,
    restDisplacementThreshold: 0.001,
    restSpeedThreshold: 0.001,
  },
  navigation: {
    damping: 23,
    stiffness: 240,
    mass: 0.86,
    restDisplacementThreshold: 0.001,
    restSpeedThreshold: 0.001,
  },
  modal: {
    damping: 21,
    stiffness: 210,
    mass: 0.9,
    restDisplacementThreshold: 0.001,
    restSpeedThreshold: 0.001,
  },
  gentle: {
    damping: 24,
    stiffness: 180,
    mass: 1,
    restDisplacementThreshold: 0.001,
    restSpeedThreshold: 0.001,
  },
};

export const getSpringConfig = (
  preset: SpringPreset,
  velocity = 0,
): MotionSpringConfig => {
  'worklet';
  return {
    ...springPresets[preset],
    velocity,
  };
};

interface ResolveTabTargetParams {
  activeIndex: number;
  translationX: number;
  velocityX: number;
  pageWidth: number;
  pageCount: number;
}

const clamp = (value: number, minimum: number, maximum: number) => {
  'worklet';
  return Math.min(Math.max(value, minimum), maximum);
};

export const resolveTabTarget = ({
  activeIndex,
  translationX,
  velocityX,
  pageWidth,
  pageCount,
}: ResolveTabTargetParams): number => {
  'worklet';
  const lastIndex = Math.max(pageCount - 1, 0);
  const current = clamp(activeIndex, 0, lastIndex);

  if (pageWidth <= 0 || pageCount <= 1) {
    return current;
  }

  const projectedTranslation = translationX + velocityX * 0.2;
  const commitDistance = pageWidth * 0.28;

  if (projectedTranslation <= -commitDistance) {
    return clamp(current + 1, 0, lastIndex);
  }

  if (projectedTranslation >= commitDistance) {
    return clamp(current - 1, 0, lastIndex);
  }

  return current;
};

interface ModalGesture {
  translationY: number;
  velocityY: number;
}

export const shouldDismissModal = ({ translationY, velocityY }: ModalGesture): boolean => {
  'worklet';
  return translationY > 112 || (translationY > 0 && velocityY > 900);
};

export const motionTiming = {
  instant: 1,
  quick: 160,
  exit: 190,
  standard: 260,
} as const;

export const motionDistance = {
  press: 1.5,
  cardEntry: 34,
  modalEntry: 48,
} as const;
