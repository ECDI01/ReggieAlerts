import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '../lib/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LENGTH = 70; // a little longer than the tick path

/** A red tick that draws itself, then gives a small bounce. */
export function AnimatedTick({ size = 96 }: { size?: number }) {
  const draw = useRef(new Animated.Value(LENGTH)).current;
  const pop = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(draw, { toValue: 0, duration: 650, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
    ]).start();
  }, [draw, pop]);

  return (
    <Animated.View style={{ transform: [{ scale: pop }] }} accessibilityLabel="Sent">
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <AnimatedPath d="M12 34 L26 48 L53 18" stroke={C.red} strokeWidth={8} strokeLinecap="square" strokeLinejoin="miter" fill="none" strokeDasharray={LENGTH} strokeDashoffset={draw} />
      </Svg>
    </Animated.View>
  );
}
