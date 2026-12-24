import React from 'react';
import { Text, View } from 'react-native';
import { useSession } from '../lib/session';
import { C } from '../lib/theme';

/** Preview only: shows where the Google ad goes. Real ads show in the phone apps. */
export function AdMobBanner() {
  const { config } = useSession();
  if (!config?.admob?.on) return null;
  return (
    <View style={{ alignItems: 'center', gap: 4, paddingVertical: 4 }}>
      <Text style={{ fontSize: 10, fontWeight: '900', letterSpacing: 1, color: C.sub }}>ADVERTISEMENT</Text>
      <View style={{ width: 300, height: 250, backgroundColor: C.hover, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <Text style={{ fontWeight: '800', color: C.sub, textAlign: 'center' }}>Google ad shows here in the app</Text>
      </View>
    </View>
  );
}
