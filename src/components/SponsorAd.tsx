import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { openWeb } from '../lib/checkout';
import { C, F, S } from '../lib/theme';

export type Sponsor = { who: 'sponsor'; id: number; kind: 'big' | 'std'; image: string; name: string; logo: string; headline: string; body: string; url: string; suburb: string };

/** A local business ad that the group accepted and Reggie placed. Always marked as sponsored. */
export function SponsorAd({ ad }: { ad: Sponsor }) {
  const big = ad.kind === 'big';
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Sponsored: ${ad.name}. ${ad.headline}`} onPress={() => ad.url && openWeb(ad.url)} style={({ pressed }) => ({ backgroundColor: pressed ? C.hover : C.white, borderWidth: 1.5, borderColor: C.line })}>
      {big && ad.image ? <Image source={{ uri: ad.image }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} /> : null}
      <View style={{ padding: S.md, gap: 6 }}>
        <Text style={{ fontSize: 10, fontWeight: '900', letterSpacing: 1, color: C.sub }}>SPONSORED · LOCAL BUSINESS</Text>
        <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
          {ad.logo ? <Image source={{ uri: ad.logo }} style={{ width: 44, height: 44, backgroundColor: C.hover }} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: F.body, fontWeight: '900', color: C.text }}>{ad.headline || ad.name}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>
              {ad.name}
              {ad.suburb ? ` · ${ad.suburb}` : ''}
            </Text>
          </View>
        </View>
        {ad.body ? <Text style={{ fontSize: F.small, color: C.text }}>{ad.body}</Text> : null}
      </View>
    </Pressable>
  );
}
