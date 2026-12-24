import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { C, F } from '../lib/theme';
import { Btn } from './ui';

const LOGO = require('../../assets/splash-icon.png');

/**
 * The loading page: the Reggie logo on black, with red speed lines racing past
 * and a white progress stripe (both run right to left), shown while the app connects and checks your sign-in.
 */
export function LoadingScreen({ error, onRetry }: { error?: string; onRetry?: () => void }) {
  const intro = useRef(new Animated.Value(0)).current;
  const lines = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const a = Animated.loop(Animated.timing(lines, { toValue: 1, duration: 1100, easing: Easing.in(Easing.quad), useNativeDriver: true }));
    const b = Animated.loop(Animated.timing(bar, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }));
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [intro, lines, bar]);

  const line = (top: number, width: number, delay: number) => {
    // Right to left, like the speed lines trailing the car in the logo.
    const x = lines.interpolate({ inputRange: [0, 1], outputRange: [260 + delay, -260 - width + delay] });
    return <Animated.View key={top} style={[s.line, { top, width, transform: [{ translateX: x }] }]} />;
  };

  return (
    <View style={s.wrap} accessibilityLabel="Reggie Alerts is loading">
      <View style={s.stage}>
        {line(40, 120, 0)}
        {line(70, 180, 60)}
        {line(100, 90, 120)}
        <Animated.Image
          source={LOGO}
          resizeMode="contain"
          style={[
            s.logo,
            {
              opacity: intro,
              transform: [{ scale: intro.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }],
            },
          ]}
        />
      </View>
      {error ? (
        <View style={{ alignItems: 'center', gap: 14, paddingHorizontal: 32 }}>
          <Text style={s.err}>{error}</Text>
          {onRetry ? <Btn label="Try again" onPress={onRetry} /> : null}
        </View>
      ) : (
        <>
          <View style={s.track}>
            <Animated.View
              style={[s.fill, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [200, -120] }) }] }]}
            />
          </View>
          <Text style={s.sub}>Connecting to Reggie Alerts…</Text>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', gap: 28 },
  stage: { width: 260, height: 160, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 220, height: 220 },
  line: { position: 'absolute', left: 0, height: 4, backgroundColor: C.red },
  track: { width: 200, height: 4, backgroundColor: C.black3, overflow: 'hidden' },
  fill: { width: 120, height: 4, backgroundColor: C.white },
  sub: { color: '#BDBDBD', fontSize: F.small, fontWeight: '600', letterSpacing: 0.5 },
  err: { color: C.white, fontSize: F.body, textAlign: 'center', lineHeight: 22 },
});
