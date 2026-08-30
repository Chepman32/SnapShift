import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import {
  Canvas,
  Circle,
  Group,
  LinearGradient,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { theme } from '../../theme';
import { AppText } from '../../components/common/AppText';

const { width, height } = Dimensions.get('window');

interface SplashScreenProps {
  onFinish: () => void;
}

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  color: string;
}

const createParticles = (count: number): Particle[] => {
  return Array.from({ length: count }).map((_, index) => {
    const angle = Math.random() * Math.PI * 2;
    const radius = 150 + Math.random() * 150;
    const targetAngle = (index / count) * Math.PI * 2;

    return {
      x: width / 2 + Math.cos(angle) * radius,
      y: height * 0.38 + Math.sin(angle) * radius,
      tx: width / 2 + Math.cos(targetAngle) * 54,
      ty: height * 0.38 + Math.sin(targetAngle) * 54,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      color:
        index % 2 === 0 ? theme.colors.primary : theme.formatColors.jpeg,
    };
  });
};

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [phase, setPhase] = useState(0);
  const [particles, setParticles] = useState<Particle[]>(() => createParticles(200));
  const [frame, setFrame] = useState(0);
  const overlayOpacity = useSharedValue(1);

  useEffect(() => {
    const timeline = [
      setTimeout(() => setPhase(1), 800),
      setTimeout(() => setPhase(2), 1600),
      setTimeout(() => {
        overlayOpacity.value = withTiming(0, {
          duration: 400,
          easing: Easing.out(Easing.cubic),
        });
      }, 2000),
      setTimeout(() => onFinish(), 2400),
    ];

    return () => {
      timeline.forEach(clearTimeout);
    };
  }, [onFinish, overlayOpacity]);

  useEffect(() => {
    let raf = 0;

    const tick = () => {
      setParticles(prev =>
        prev.map(particle => {
          const towardX = (particle.tx - particle.x) * 0.04;
          const towardY = (particle.ty - particle.y) * 0.04;

          if (phase <= 1) {
            return {
              ...particle,
              x: particle.x + towardX,
              y: particle.y + towardY,
            };
          }

          return {
            ...particle,
            x: particle.x + particle.vx * 6,
            y: particle.y + particle.vy * 6 + frame * 0.004,
            vx: particle.vx * 0.985,
            vy: particle.vy * 0.992,
          };
        }),
      );

      setFrame(value => value + 1);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frame, phase]);

  const textStyle = useAnimatedStyle(() => ({
    opacity: phase >= 2 ? withTiming(1, { duration: 450 }) : withTiming(0, { duration: 180 }),
    transform: [
      {
        scale: phase >= 2 ? withTiming(1, { duration: 450 }) : withTiming(0.85, { duration: 180 }),
      },
    ],
  }));

  const screenStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const logoShape = useMemo(
    () => ({
      x: width / 2 - 60,
      y: height * 0.38 - 60,
      size: 120,
    }),
    [],
  );

  return (
    <Animated.View style={[styles.container, screenStyle]}>
      <Canvas style={styles.canvas}>
        {phase <= 1 ? (
          <Group>
            {particles.map((particle, index) => (
              <Circle key={index} cx={particle.x} cy={particle.y} r={1.6} color={particle.color} />
            ))}
          </Group>
        ) : null}

        <Group transform={[{ translateX: logoShape.x }, { translateY: logoShape.y }]}>
          <RoundedRect x={10} y={10} width={80} height={100} r={24} transform={[{ rotate: -0.2 }]}> 
            <LinearGradient
              start={vec(0, 0)}
              end={vec(80, 100)}
              colors={[theme.colors.primary, theme.formatColors.png]}
            />
          </RoundedRect>
          <RoundedRect x={50} y={10} width={80} height={100} r={24} transform={[{ rotate: 0.2 }]}> 
            <LinearGradient
              start={vec(0, 0)}
              end={vec(80, 100)}
              colors={[theme.formatColors.jpeg, theme.formatColors.heic]}
            />
          </RoundedRect>
        </Group>

        {phase >= 1 ? (
          <Group>
            {particles.slice(0, 120).map((particle, index) => (
              <Circle key={`blast-${index}`} cx={particle.x} cy={particle.y} r={2} color={particle.color} />
            ))}
          </Group>
        ) : null}
      </Canvas>

      <Animated.View style={[styles.wordmarkWrap, textStyle]}>
        <AppText variant="displayMedium" style={styles.wordmark}>
          SnapShift
        </AppText>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.background,
    zIndex: 20,
  },
  canvas: {
    ...StyleSheet.absoluteFillObject,
  },
  wordmarkWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '56%',
    alignItems: 'center',
  },
  wordmark: {
    color: theme.colors.gray900,
  },
});
