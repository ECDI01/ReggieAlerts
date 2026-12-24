import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { startAds } from '../lib/admob';
import { useSession } from '../lib/session';
import { C } from '../lib/theme';

/** A Google AdMob banner (300×250) between posts in free groups. Hides itself if no ad loads. */
export function AdMobBanner() {
  const { config } = useSession();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const cfg = config?.admob;
  useEffect(() => {
    if (cfg?.on) startAds().then(setReady);
  }, [cfg?.on]);
  if (!cfg?.on || !ready || failed) return null;
  const unit = (Platform.OS === 'ios' ? cfg.ios : cfg.android) || TestIds.BANNER;
  return (
    <View style={{ alignItems: 'center', gap: 4, paddingVertical: 4 }} accessibilityLabel="Advertisement">
      <Text style={{ fontSize: 10, fontWeight: '900', letterSpacing: 1, color: C.sub }}>ADVERTISEMENT</Text>
      <BannerAd unitId={unit} size={BannerAdSize.MEDIUM_RECTANGLE} requestOptions={{ requestNonPersonalizedAdsOnly: true }} onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}
