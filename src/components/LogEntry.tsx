import React from 'react';
import { Text, View } from 'react-native';
import { day, km, money } from '../lib/format';
import { C, F, S } from '../lib/theme';
import type { Log } from '../lib/types';
import { Tag } from './ui';

export function LogEntry({ l }: { l: Log }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S.sm }}>
        <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{day(l.date)}</Text>
        {l.cost ? <Text style={{ fontSize: F.body, fontWeight: '900', color: C.text }}>{money(l.cost)}</Text> : null}
      </View>
      <Text style={{ fontSize: F.body, fontWeight: '800', color: C.text }}>{l.types.join(', ') || l.type}</Text>
      <Text style={{ fontSize: F.small, color: C.sub }}>{[l.odometer ? km(l.odometer) : '', l.provider].filter(Boolean).join(' · ')}</Text>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {l.by_mechanic ? <Tag label={`BY ${l.author.toUpperCase()}`} /> : null}
        {l.files?.length ? <Tag label={`${l.files.length} FILE${l.files.length === 1 ? '' : 'S'}`} /> : null}
      </View>
    </View>
  );
}
