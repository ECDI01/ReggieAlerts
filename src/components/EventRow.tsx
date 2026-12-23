import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F, S } from '../lib/theme';
import type { EventCard } from '../lib/types';
import { Tag } from './ui';

/** An event in a list: date block, title, place, going count. */
export function EventRow({ e }: { e: EventCard }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${e.title}, ${e.date}`} onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(e.id) } })} style={({ pressed }) => [s.card, pressed && { backgroundColor: C.hover }]}>
      {e.image ? <Image source={{ uri: e.image }} style={s.img} /> : null}
      <View style={s.body}>
        <View style={s.date}>
          <Text style={s.dow}>{e.dow}</Text>
          <Text style={s.day}>{e.day}</Text>
          <Text style={s.mon}>{e.mon}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.title} numberOfLines={2}>
            {e.status === 'cancelled' ? 'CANCELLED: ' : ''}
            {e.title}
          </Text>
          <Text style={s.sub} numberOfLines={1}>
            {e.time}
            {e.place || e.town ? ` · ${[e.place, e.town].filter(Boolean).join(', ')}` : ''}
          </Text>
          <Text style={s.sub} numberOfLines={1}>
            {e.group.name}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
            <Tag label={e.entry === 'ticketed' ? `TICKETS${e.price ? ' FROM ' + e.price : ''}` : 'FREE'} kind={e.entry === 'ticketed' ? 'black' : 'line'} />
            {e.me === 'going' ? <Tag label="YOU'RE GOING" kind="red" /> : e.me === 'maybe' ? <Tag label="MAYBE" /> : null}
            {e.going ? <Tag label={`${e.going} GOING`} /> : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  img: { width: '100%', aspectRatio: 21 / 9, backgroundColor: C.hover },
  body: { flexDirection: 'row', gap: S.md, padding: S.md },
  date: { width: 54, backgroundColor: C.black, alignItems: 'center', paddingVertical: 6, alignSelf: 'flex-start' },
  dow: { color: C.red, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  day: { color: C.white, fontSize: 22, fontWeight: '900', lineHeight: 26 },
  mon: { color: C.white, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: F.large, fontWeight: '900', color: C.text },
  sub: { fontSize: F.small, color: C.sub },
});
