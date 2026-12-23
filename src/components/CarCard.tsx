import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { carName } from '../lib/format';
import { C, F, S } from '../lib/theme';
import type { Vehicle } from '../lib/types';
import { Icon, Plate, Tag } from './ui';

export function carAlerts(v: Vehicle) {
  const out: { label: string; kind: 'red' | 'black' | 'line' }[] = [];
  if (v.stolen) out.push({ label: 'REPORTED STOLEN', kind: 'red' });
  if (v.status === 'rejected') out.push({ label: 'NOT CONFIRMED', kind: 'red' });
  else if (v.proof_required && v.verification !== 'pending') out.push({ label: 'PROOF NEEDED', kind: 'red' });
  else if (v.verification === 'pending') out.push({ label: 'PROOF BEING CHECKED', kind: 'line' });
  if (v.unread) out.push({ label: `${v.unread} NEW MESSAGE${v.unread === 1 ? '' : 'S'}`, kind: 'black' });
  if (v.pending_logs) out.push({ label: `${v.pending_logs} LOGBOOK ENTR${v.pending_logs === 1 ? 'Y' : 'IES'} TO REVIEW`, kind: 'black' });
  if (v.mech_requests) out.push({ label: 'WORKSHOP REQUEST', kind: 'black' });
  return out;
}

export function CarCard({ v, onPress }: { v: Vehicle; onPress: () => void }) {
  const alerts = carAlerts(v);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${carName(v)}, plate ${v.rego}`} onPress={onPress} style={({ pressed }) => [s.card, pressed && { backgroundColor: C.hover }]}>
      <View style={s.photo}>
        {v.photo ? <Image source={{ uri: v.photo }} style={StyleSheet.absoluteFill} /> : <Icon name="truck" size={30} color={C.faint} />}
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        <Plate rego={v.rego} state={v.state} size="sm" />
        <Text style={s.name} numberOfLines={2}>
          {carName(v) || 'My car'}
        </Text>
        {v.colour ? <Text style={s.sub}>{v.colour}</Text> : null}
        {alerts.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {alerts.map((a) => (
              <Tag key={a.label} label={a.label} kind={a.kind} />
            ))}
          </View>
        ) : null}
      </View>
      <Icon name="chevron-right" color={C.faint} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: S.md, alignItems: 'center', backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md },
  photo: { width: 96, height: 96, backgroundColor: C.hover, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontSize: F.large, fontWeight: '900', color: C.text },
  sub: { fontSize: F.small, color: C.sub, marginTop: -4 },
});
