import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Btn, Empty, ErrorBox, Icon, Screen, Select, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { km } from '../../lib/format';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import type { Sale } from '../../lib/types';

type Res = { items: Sale[]; total: number; page: number; pages: number; makes: string[] };

const SORTS = [
  { value: 'new', label: 'Newest first' },
  { value: 'price', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'km', label: 'Lowest kilometres' },
  { value: 'year', label: 'Newest cars' },
];
const PRICES = ['', '5000', '10000', '15000', '20000', '30000', '40000', '60000'].map((v) => ({ value: v, label: v ? `Up to $${Number(v).toLocaleString('en-AU')}` : 'Any price' }));
const YEARS = (() => {
  const y = new Date().getFullYear();
  return ['', ...[2, 5, 10, 15, 20].map((n) => String(y - n))].map((v) => ({ value: v, label: v ? `${v} or newer` : 'Any year' }));
})();

export default function Sales() {
  const { config } = useSession();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const [make, setMake] = useState('');
  const [body, setBody] = useState('');
  const [pmax, setPmax] = useState('');
  const [ymin, setYmin] = useState('');
  const [sort, setSort] = useState('new');
  const [filters, setFilters] = useState(false);
  const [data, setData] = useState<Res | null>(null);
  const [items, setItems] = useState<Sale[]>([]);
  const [busy, setBusy] = useState(true);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');

  const load = async (page = 1) => {
    if (page === 1) setBusy(true);
    else setMore(true);
    try {
      const r = await api.get<Res>('sales', { q, loc, make, body, pmax, ymin, sort, page, per_page: 20 });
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
  }, [make, body, pmax, ymin, sort]);

  const active = [make, body, pmax, ymin].filter(Boolean).length;

  return (
    <Screen title="Cars for sale" back>
      <View style={{ gap: S.sm }}>
        <View style={st.search}>
          <Icon name="search" color={C.sub} />
          <TextInput value={q} onChangeText={setQ} placeholder="Make, model or keyword" placeholderTextColor={C.faint} returnKeyType="search" onSubmitEditing={() => load(1)} style={st.input} accessibilityLabel="Search cars" />
        </View>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={[st.search, { flex: 1 }]}>
            <Icon name="map-pin" color={C.sub} />
            <TextInput value={loc} onChangeText={setLoc} placeholder="Suburb or postcode" placeholderTextColor={C.faint} returnKeyType="search" onSubmitEditing={() => load(1)} style={st.input} accessibilityLabel="Where?" />
          </View>
          <Btn label="Search" onPress={() => load(1)} />
        </View>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Btn small kind={filters || active ? 'black' : 'line'} icon="sliders" label={`Filters${active ? ` (${active})` : ''}`} onPress={() => setFilters(!filters)} />
          <View style={{ flex: 1 }} />
        </View>
        {filters ? (
          <View style={{ gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md }}>
            <Select label="Make" value={make} options={[{ value: '', label: 'Any make' }, ...(data?.makes ?? []).map((m) => ({ value: m, label: m }))]} onChange={setMake} />
            <Select label="Body" value={body} options={[{ value: '', label: 'Any body' }, ...(config?.sales?.body ?? []).map((b) => ({ value: b, label: b }))]} onChange={setBody} />
            <Select label="Price" value={pmax} options={PRICES} onChange={setPmax} />
            <Select label="Year" value={ymin} options={YEARS} onChange={setYmin} />
            <Select label="Sort" value={sort} options={SORTS} onChange={setSort} />
            {active ? <Btn small kind="ghost" label="Clear filters" onPress={() => { setMake(''); setBody(''); setPmax(''); setYmin(''); }} /> : null}
          </View>
        ) : null}
      </View>

      {err ? <ErrorBox message={err} onRetry={() => load(1)} /> : null}
      {busy ? <ActivityIndicator color={C.red} style={{ marginTop: S.xl }} /> : null}
      {!busy && data ? <Text style={{ fontSize: F.small, color: C.sub }}>{data.total} car{data.total === 1 ? '' : 's'}</Text> : null}
      {!busy && data && !items.length ? <Empty icon="tag" title="No cars match" body="Try fewer filters or a nearby suburb." /> : null}
      {!busy
        ? items.map((s) => (
            <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.title}, ${s.price_text}`} onPress={() => router.push({ pathname: '/sales/[id]', params: { id: String(s.id) } })} style={({ pressed }) => [st.card, pressed && { backgroundColor: C.hover }]}>
              <View style={st.photo}>
                {s.photos[0] ? <Image source={{ uri: s.photos[0].url }} style={StyleSheet.absoluteFill} /> : <Icon name="truck" size={40} color={C.faint} />}
                {s.status === 'sold' ? (
                  <View style={st.sold}>
                    <Text style={{ color: C.white, fontWeight: '900', letterSpacing: 1 }}>SOLD</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ padding: S.md, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S.sm }}>
                  <Text style={{ flex: 1, fontSize: F.large, fontWeight: '900', color: C.text }} numberOfLines={2}>
                    {s.title}
                  </Text>
                  <Text style={{ fontSize: F.large, fontWeight: '900', color: C.red }}>{s.price_text}</Text>
                </View>
                <Text style={{ fontSize: F.small, color: C.sub }}>{[s.odometer ? km(s.odometer) : '', s.transmission, s.fuel, s.suburb ? `${s.suburb} ${s.state}` : ''].filter(Boolean).join(' · ')}</Text>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {s.verified ? <Tag label="OWNER CONFIRMED" kind="black" /> : null}
                  {s.service_records ? <Tag label={`${s.service_records} SERVICE RECORD${s.service_records === 1 ? '' : 'S'}`} /> : null}
                  {s.safety_cert ? <Tag label="RWC" /> : null}
                  {s.demo ? <Tag label="EXAMPLE" /> : null}
                </View>
              </View>
            </Pressable>
          ))
        : null}
      {!busy && data && data.page < data.pages ? <Btn kind="line" label="Show more cars" busy={more} onPress={() => load(data.page + 1)} /> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.field, paddingHorizontal: 12, minHeight: 50 },
  input: { flex: 1, fontSize: F.body, color: C.text, minHeight: 48 },
  card: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  photo: { aspectRatio: 16 / 9, backgroundColor: C.hover, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  sold: { position: 'absolute', top: 10, left: 10, backgroundColor: C.red, paddingHorizontal: 10, paddingVertical: 4 },
});
