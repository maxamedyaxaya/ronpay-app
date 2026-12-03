import { useEffect, useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '@/lib/theme';

/**
 * Northern-lights background for the welcome screen, in the logo's purple: curtains of long thin
 * light rays that are bright at the bottom and fade out upwards, swaying slowly.
 * Decoration only: hidden from screen readers and not touchable. No movement when the phone
 * asks for reduced motion.
 */

/** Same numbers every time, so the picture doesn't change on each render. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type CurtainSpec = {
  id: string;
  color: string;
  core: string;
  /** Height of the bright bottom edge, as a share of the screen height. */
  base: number;
  wave: number;
  rayMin: number;
  rayMax: number;
  opacity: number;
  sway: number;
  seconds: number;
  seed: number;
};

const CURTAINS: CurtainSpec[] = [
  { id: 'a', color: colors.purple, core: colors.tier.royal, base: 0.36, wave: 46, rayMin: 120, rayMax: 300, opacity: 0.75, sway: 14, seconds: 7, seed: 11 },
  { id: 'b', color: colors.violet, core: colors.tier.royal, base: 0.5, wave: 34, rayMin: 90, rayMax: 220, opacity: 0.5, sway: -18, seconds: 9, seed: 23 },
  { id: 'c', color: colors.purple, core: colors.violet, base: 0.24, wave: 28, rayMin: 70, rayMax: 170, opacity: 0.35, sway: 10, seconds: 11, seed: 37 },
];

/** Extra width on each side, so the swaying never shows an edge. */
const BLEED = 40;

function Curtain({ spec, width, height }: { spec: CurtainSpec; width: number; height: number }) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    t.value = withRepeat(withTiming(1, { duration: spec.seconds * 1000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduceMotion, spec.seconds, t]);

  const moving = useAnimatedStyle(() => ({
    transform: [{ translateX: (t.value - 0.5) * spec.sway * 2 }],
    opacity: 0.7 + 0.3 * t.value,
  }));

  const { rays, glow } = useMemo(() => {
    const rand = seeded(spec.seed);
    const w = width + BLEED * 2;
    const baseY = height * spec.base;
    const phase = rand() * Math.PI * 2;
    // The bottom edge: two waves on top of each other, like a real curtain fold.
    const edge = (x: number) => baseY + Math.sin(x / 70 + phase) * spec.wave + Math.sin(x / 23 + phase * 2) * spec.wave * 0.25;
    const list: { x: number; y: number; w: number; h: number; o: number }[] = [];
    for (let x = 0; x < w; x += 3 + rand() * 3) {
      // Ray length rises and falls in bands, so the curtain has brighter "folds".
      const band = 0.5 + 0.5 * Math.sin(x / 41 + phase * 3);
      const h = spec.rayMin + (spec.rayMax - spec.rayMin) * (0.35 * rand() + 0.65 * band);
      list.push({ x, y: edge(x) - h, w: 1.2 + rand() * 2.6, h, o: 0.35 + 0.65 * rand() * (0.4 + 0.6 * band) });
    }
    // Soft haze behind the rays: the area between the bottom edge and the average ray top.
    const top = (spec.rayMin + spec.rayMax) / 2;
    let d = `M 0 ${edge(0)}`;
    for (let x = 8; x <= w; x += 8) d += ` L ${x} ${edge(x)}`;
    for (let x = w; x >= 0; x -= 8) d += ` L ${x} ${edge(x) - top}`;
    return { rays: list, glow: `${d} Z` };
  }, [spec, width, height]);

  return (
    <Animated.View pointerEvents="none" className="absolute inset-y-0" style={[{ left: -BLEED, width: width + BLEED * 2, opacity: spec.opacity }, moving]}>
      <Svg width={width + BLEED * 2} height={height}>
        <Defs>
          <LinearGradient id={`ray-${spec.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={spec.color} stopOpacity="0" />
            <Stop offset="0.65" stopColor={spec.color} stopOpacity="0.55" />
            <Stop offset="0.92" stopColor={spec.core} stopOpacity="0.95" />
            <Stop offset="1" stopColor={spec.core} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={`haze-${spec.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={spec.color} stopOpacity="0" />
            <Stop offset="0.8" stopColor={spec.color} stopOpacity="0.22" />
            {/* Fade out at the very bottom too, so the curtain has no hard edge. */}
            <Stop offset="1" stopColor={spec.color} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={glow} fill={`url(#haze-${spec.id})`} />
        {rays.map((r, i) => (
          <Rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.w / 2} fill={`url(#ray-${spec.id})`} opacity={r.o} />
        ))}
      </Svg>
    </Animated.View>
  );
}

export function AuroraBackground() {
  const { width, height } = useWindowDimensions();

  const stars = useMemo(() => {
    const rand = seeded(5);
    return Array.from({ length: 46 }, () => ({ x: rand() * width, y: rand() * height * 0.6, r: 0.5 + rand() * 1.1, o: 0.15 + rand() * 0.5 }));
  }, [width, height]);

  return (
    <View className="absolute inset-0 overflow-hidden" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height} className="absolute inset-0">
        <Defs>
          {/* Night sky: a little lighter near the horizon, dark again at the bottom for the buttons. */}
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg} />
            <Stop offset="0.45" stopColor={colors.surface} />
            <Stop offset="1" stopColor={colors.bg} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#sky)" />
        {stars.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={colors.white} opacity={s.o} />
        ))}
      </Svg>
      {CURTAINS.map((c) => (
        <Curtain key={c.id} spec={c} width={width} height={height} />
      ))}
    </View>
  );
}
