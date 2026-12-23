import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stars } from '../../components/Stars';
import { Btn, Empty, ErrorBox, Icon, Screen, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import type { Biz } from '../../lib/types';

type Res = { items: Biz[]; total: number; page: number; pages: number; categories: { key: string; label: string; count: number }[] };

export default function Services() {
  const { user } = useSession();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const [cat, setCat] = useState('');
  const [saved, setSaved] = useState(false);
  const [data, setData] = useState<Res | null>(null);
  const [items, setItems] = useState<Biz[]>([]);
  const [busy, setBusy] = useState(true);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');

  const load = async (page = 1) => {
    if (page === 1) setBusy(true);
    else setMore(true);
    try {
      const r = await api.get<Res>('directory', { q, loc, cat, saved: saved ? 1 : '', page, per_page: 20 });
      setData(r);
      setItems(page === 1 ? r.items : [...items, ...r.items]);
      setErr('');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
      setMore(false);
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, saved]);

  return (
    <Screen title="Local services" pad={false}>
      <View style={{ padding: S.lg, gap: S.sm }}>
        <View style={st.search}>
          <Icon name="search" color={C.sub} />
          <TextInput value={q} onChangeText={setQ} placeholder="Mechanic, tyres, tint…" placeholderTextColor={C.faint} returnKeyType="search" onSubmitEditing={() => load(1)} style={st.searchInput} accessibilityLabel="What do you need?" />
        </View>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={[st.search, { flex: 1 }]}>
            <Icon name="map-pin" color={C.sub} />
            <TextInput value={loc} onChangeText={setLoc} placeholder="Suburb or postcode" placeholderTextColor={C.faint} returnKeyType="search" onSubmitEditing={() => load(1)} style={st.searchInput} accessibilityLabel="Where?" />
          </View>
          <Btn label="Search" onPress={() => load(1)} />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: S.lg, paddingBottom: S.md }}>
        {user ? <Chip label="Saved" icon="heart" on={saved} onPress={() => setSaved(!saved)} /> : null}
        <Chip label="All" on={!cat} onPress={() => setCat('')} />
        {(data?.categories ?? [])
          .filter((c) => c.count > 0 || c.key === cat)
          .map((c) => (
            <Chip key={c.key} label={`${c.label} (${c.count})`} on={cat === c.key} onPress={() => setCat(cat === c.key ? '' : c.key)} />
          ))}
      </ScrollView>

      <View style={{ paddingHorizontal: S.lg, gap: S.sm }}>
        {err ? <ErrorBox message={err} onRetry={() => load(1)} /> : null}
        {busy ? <ActivityIndicator color={C.red} style={{ marginTop: S.xl }} /> : null}
        {!busy && data ? <Text style={{ fontSize: F.small, color: C.sub }}>{data.total} business{data.total === 1 ? '' : 'es'}</Text> : null}
        {!busy && data && !items.length ? <Empty icon="tool" title={saved ? 'No saved businesses' : 'No businesses found'} body={saved ? 'Tap the heart on a business to save it here.' : 'Try a different word or a nearby suburb.'} /> : null}
        {!busy &&
          items.map((b) => (
            <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.name} onPress={() => router.push({ pathname: '/business/[id]', params: { id: String(b.id) } })} style={({ pressed }) => [st.card, pressed && { backgroundColor: C.hover }]}>
              <View style={st.logo}>{b.logo ? <Image source={{ uri: b.logo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Text style={{ color: C.white, fontWeight: '900', fontSize: 20 }}>{b.name.slice(0, 1).toUpperCase()}</Text>}</View>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Text style={{ flex: 1, fontSize: F.body, fontWeight: '900', color: C.text }} numberOfLines={2}>
                    {b.name}
                  </Text>
                  {b.saved ? <Icon name="heart" size={16} color={C.red} /> : null}
                </View>
                <Text style={{ fontSize: F.small, color: C.sub }} numberOfLines={1}>
                  {b.cat_label}
                  {b.suburb ? ` · ${b.suburb} ${b.state}` : ''}
                </Text>
                <Stars rating={b.rating} count={b.rating_count} />
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {b.featured ? <Tag label="FEATURED" kind="red" /> : null}
                  {b.quotes && b.contactable ? <Tag label="QUOTES" kind="black" /> : null}
                  {b.demo ? <Tag label="EXAMPLE" /> : null}
                </View>
              </View>
            </Pressable>
          ))}
        {!busy && data && data.page < data.pages ? <Btn kind="line" label="Show more" busy={more} onPress={() => load(data.page + 1)} /> : null}
        <View style={{ height: S.xl }} />
      </View>
    </Screen>
  );
}

function Chip({ label, on, onPress, icon }: { label: string; on: boolean; onPress: () => void; icon?: any }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => [st.chip, pressed && !on && { backgroundColor: C.hover }, on && { backgroundColor: C.red, borderColor: C.red }]}>
      {icon ? <Icon name={icon} size={14} color={on ? C.white : C.text} /> : null}
      <Text style={{ fontSize: F.small, fontWeight: '800', color: on ? C.white : C.text }}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.field, paddingHorizontal: 12, minHeight: 50 },
  searchInput: { flex: 1, fontSize: F.body, color: C.text, minHeight: 48 },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, paddingHorizontal: 12, minHeight: 38 },
  card: { flexDirection: 'row', gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md },
  logo: { width: 64, height: 64, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
