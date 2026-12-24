import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, F } from '../lib/theme';

/** Five stars, filled to the rating (rounded to whole stars). */
export function Stars({ rating, count, size = 14, bare }: { rating: number; count?: number; size?: number; bare?: boolean }) {
  const r = Math.round(rating);
  if (bare)
    return (
      <View style={{ flexDirection: 'row', gap: 2 }} accessible accessibilityLabel={`Rated ${rating.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Feather key={i} name="star" size={size} color={i <= r ? C.red : C.field} />
        ))}
      </View>
    );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }} accessibilityLabel={count ? `Rated ${rating.toFixed(1)} out of 5 from ${count} reviews` : 'No reviews yet'}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Feather key={i} name="star" size={size} color={i <= r && count ? C.red : C.field} />
      ))}
      {count ? <Text style={{ fontSize: F.small, color: C.sub, marginLeft: 4 }}>{rating.toFixed(1)} ({count})</Text> : <Text style={{ fontSize: F.small, color: C.faint, marginLeft: 4 }}>No reviews yet</Text>}
    </View>
  );
}

/** Tap a star to rate. */
export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="adjustable" accessibilityLabel={`Rating ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${i} star${i === 1 ? '' : 's'}`} hitSlop={6} onPress={() => onChange(i)}>
          <Feather name="star" size={36} color={i <= value ? C.red : C.field} />
        </Pressable>
      ))}
    </View>
  );
}
