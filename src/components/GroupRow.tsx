import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F, S } from '../lib/theme';
import type { GroupCard } from '../lib/types';
import { Icon, Tag } from './ui';

export function GroupRow({ g }: { g: GroupCard }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={g.name} onPress={() => router.push({ pathname: '/group/[slug]', params: { slug: g.slug } })} style={({ pressed }) => [s.card, pressed && { backgroundColor: C.hover }]}>
      <View style={s.logo}>{g.logo ? <Image source={{ uri: g.logo }} style={StyleSheet.absoluteFill} /> : <Text style={{ color: C.white, fontWeight: '900', fontSize: 22 }}>{g.name.slice(0, 1).toUpperCase()}</Text>}</View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontSize: F.body, fontWeight: '900', color: C.text }} numberOfLines={2}>
          {g.name}
        </Text>
        <Text style={{ fontSize: F.small, color: C.sub }} numberOfLines={1}>
          {g.type}
          {g.town ? ` · ${g.town} ${g.state}` : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          <Tag label={`${g.members} MEMBER${g.members === 1 ? '' : 'S'}`} />
          {g.membership === 'paid' ? <Tag label={g.price ? g.price.toUpperCase() : 'PAID'} kind="black" /> : null}
          {g.access !== 'open' ? <Tag label="INVITE ONLY" /> : null}
          {g.admin ? <Tag label="YOU RUN THIS" kind="red" /> : null}
        </View>
      </View>
      <Icon name="chevron-right" color={C.faint} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md },
  logo: { width: 56, height: 56, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
