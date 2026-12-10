import React from 'react';
import { Text, View } from 'react-native';
import { money } from '../lib/helpers';
import { colors, radius, space } from '../lib/theme';

/**
 * The current business listing price as a sale price marked down from the
 * standard price (offer from biz/offer or app/config.business). Tiers are never shown.
 */
export function OfferCard({ offer, cycle }: { offer: any; cycle: 'monthly' | 'annual' }) {
  if (!offer || !offer.price) return null;
  const yearly = cycle === 'annual';
  const now = yearly ? offer.year_price : offer.price;
  const ratio = offer.price ? Number(offer.year_price) / Number(offer.price) : 12;
  const standard = offer.standard ? (yearly ? Number(offer.standard) * ratio : Number(offer.standard)) : 0;
  const freeDays = offer.trial_days?.[yearly ? 'annual' : 'monthly'] ?? (yearly ? 60 : 30);
  const per = yearly ? '/year' : '/month';
  return (
    <View style={{ backgroundColor: colors.charcoal, borderRadius: radius.lg, padding: space.lg, marginBottom: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
        <Text style={{ color: colors.white, fontSize: 30, fontWeight: '800' }}>
          {money(now)}
          <Text style={{ fontSize: 15, fontWeight: '600' }}>{per}</Text>
        </Text>
        {standard > Number(now) ? (
          <Text style={{ color: '#A0A0A0', fontSize: 16, textDecorationLine: 'line-through', marginBottom: 4 }}>
            {money(standard)}
            {per}
          </Text>
        ) : null}
      </View>
      <Text style={{ color: colors.magenta, fontWeight: '800', marginTop: 6 }}>First {String(freeDays)} days free</Text>
      <Text style={{ color: '#CCCCCC', marginTop: 4, fontSize: 13 }}>Price locked in while your listing stays active. Cancel any time.</Text>
    </View>
  );
}
