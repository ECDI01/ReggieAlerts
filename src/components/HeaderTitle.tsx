import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { colors } from '../lib/theme';

const logo = require('../../assets/header-logo.png');

/** The page heading, centred. */
export function HeaderTitle({ children, tintColor }: { children?: React.ReactNode; tintColor?: string }) {
  // Keep clear of the back arrow and logo on the left (and the same space on the right, so it stays centred).
  const { width } = useWindowDimensions();
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      maxFontSizeMultiplier={1.1}
      style={{ color: tintColor ?? colors.white, fontSize: 17, fontWeight: '700', maxWidth: Math.max(120, width - 2 * 90), textAlign: 'center' }}
    >
      {children}
    </Text>
  );
}

/** Left side of every header: a back arrow when there's somewhere to go back to, then the Reggie Alerts logo. */
export function HeaderLeft({ canGoBack, tintColor }: { canGoBack?: boolean; tintColor?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: canGoBack ? 4 : 14 }}>
      {canGoBack ? (
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          style={({ pressed }) => [{ paddingHorizontal: 4, paddingVertical: 4 }, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="chevron-back" size={26} color={tintColor ?? colors.white} />
        </Pressable>
      ) : null}
      <Image source={logo} style={{ width: 50, height: 24 }} resizeMode="contain" accessible accessibilityLabel="Reggie Alerts" />
    </View>
  );
}
