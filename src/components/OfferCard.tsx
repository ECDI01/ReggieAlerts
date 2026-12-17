import React from 'react';
import { Text, View } from 'react-native';
import { money } from '../lib/helpers';
import { colors, radius, space } from '../lib/theme';

/**
 * The current business listing price as a sale price marked down from the
 * standard price (offer from biz/offer or app/config.business). Tiers are never shown.
 */
/** True while the first businesses (20 by default) can still list free for life. */
export function freeLifeOpen(offer: any): boolean {
  return Number(offer?.free_life?.left ?? 0) > 0;
}

/** The launch offer: free for life for the first businesses. */
export function FreeLifeCard({ offer }: { offer: any }) {
  const total = Number(offer?.free_life?.total ?? 20);
  const left = Number(offer?.free_life?.left ?? 0);
  return (
    <View style={{ backgroundColor: colors.charcoal, borderLeftWidth: 6, borderLeftColor: colors.magenta, padding: space.lg, marginBottom: space.md }}>
      <Text style={{ color: colors.magenta, fontWeight: '800', letterSpacing: 1, fontSize: 12 }}>LAUNCH OFFER</Text>
      <Text style={{ color: colors.white, fontSize: 20, fontWeight: '800', marginTop: 4 }}>Free for life for our first {total} businesses</Text>
      <Text style={{ color: colors.white, fontSize: 30, fontWeight: '800', marginTop: 6 }}>
        $0<Text style={{ fontSize: 15, fontWeight: '600' }}> forever</Text>
      </Text>
      <Text style={{ color: '#CCCCCC', marginTop: 6, fontSize: 14 }}>No card, no trial that runs out, no end date. Free for as long as you keep your account.</Text>
      <Text style={{ color: colors.magenta, fontWeight: '800', marginTop: 8 }}>
        {left < total ? 'Only ' : ''}
        {left} of {total} free spots left
      </Text>
    </View>
  );
}

export function OfferCard({ offer, cycle }: { offer: any; cycle: 'monthly' | 'annual' }) {
  if (freeLifeOpen(offer)) return <FreeLifeCard offer={offer} />;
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
