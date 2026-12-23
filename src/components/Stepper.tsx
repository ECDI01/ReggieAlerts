import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, F } from '../lib/theme';

export function Stepper({ n, max, onChange }: { n: number; max: number; onChange: (n: number) => void }) {
  const b = (label: string, d: number, dis: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={d > 0 ? 'Add one' : 'Remove one'} disabled={dis} onPress={() => onChange(n + d)} style={({ pressed }) => ({ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: dis ? C.line : C.black, backgroundColor: pressed ? C.hover : C.white })}>
      <Text style={{ fontSize: 20, fontWeight: '900', color: dis ? C.faint : C.text }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {b('−', -1, n <= 0)}
      <Text style={{ minWidth: 22, textAlign: 'center', fontWeight: '900', fontSize: F.large }}>{n}</Text>
      {b('+', 1, n >= max)}
    </View>
  );
}
