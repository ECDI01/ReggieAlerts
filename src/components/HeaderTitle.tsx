import React from 'react';
import { Image, Text, View } from 'react-native';
import { colors } from '../lib/theme';

const logo = require('../../assets/header-logo.png');

/** Page heading with the Reggie logo to its left. Used for every screen's header. */
export function HeaderTitle({ children, tintColor }: { children?: React.ReactNode; tintColor?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
      <Image source={logo} style={{ width: 50, height: 24 }} resizeMode="contain" accessibilityIgnoresInvertColors accessible={false} />
      <Text numberOfLines={1} style={{ color: tintColor ?? colors.white, fontSize: 17, fontWeight: '700', flexShrink: 1 }}>
        {children}
      </Text>
    </View>
  );
}
