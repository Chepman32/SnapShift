import {
  getSpringConfig,
  resolveTabTarget,
  shouldDismissModal,
} from '../src/motion/motion';

describe('iOS-style motion physics', () => {
  describe('resolveTabTarget', () => {
    it('advances on a short, fast left flick', () => {
      expect(
        resolveTabTarget({
          activeIndex: 0,
          translationX: -24,
          velocityX: -900,
          pageWidth: 390,
          pageCount: 3,
        }),
      ).toBe(1);
    });

    it('returns on a committed right drag', () => {
      expect(
        resolveTabTarget({
          activeIndex: 2,
          translationX: 170,
          velocityX: 80,
          pageWidth: 390,
          pageCount: 3,
        }),
      ).toBe(1);
    });

    it('settles back when neither distance nor velocity commits the gesture', () => {
      expect(
        resolveTabTarget({
          activeIndex: 1,
          translationX: 40,
          velocityX: 120,
          pageWidth: 390,
          pageCount: 3,
        }),
      ).toBe(1);
    });

    it('never projects beyond the first or last tab', () => {
      expect(
        resolveTabTarget({
          activeIndex: 0,
          translationX: 180,
          velocityX: 1200,
          pageWidth: 390,
          pageCount: 3,
        }),
      ).toBe(0);
      expect(
        resolveTabTarget({
          activeIndex: 2,
          translationX: -180,
          velocityX: -1200,
          pageWidth: 390,
          pageCount: 3,
        }),
      ).toBe(2);
    });
  });

  describe('modal dismissal', () => {
    it('dismisses from either a committed drag or a fast downward flick', () => {
      expect(shouldDismissModal({ translationY: 130, velocityY: 100 })).toBe(true);
      expect(shouldDismissModal({ translationY: 24, velocityY: 1050 })).toBe(true);
    });

    it('springs back for small or upward gestures', () => {
      expect(shouldDismissModal({ translationY: 42, velocityY: 250 })).toBe(false);
      expect(shouldDismissModal({ translationY: -150, velocityY: -1200 })).toBe(false);
    });
  });

  it('preserves gesture velocity in spring configurations', () => {
    expect(getSpringConfig('navigation', -2.4)).toMatchObject({
      damping: 23,
      stiffness: 240,
      velocity: -2.4,
    });
  });
});
