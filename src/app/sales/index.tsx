import { router, Stack } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { Badge, Button, Card, Empty, Field, Loading, Notice, P, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { listOf, money, pick } from '../../lib/helpers';
import { colors, radius, space } from '../../lib/theme';

const SORTS = [
  { value: 'new', label: 'Newest' },
  { value: 'price', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'km', label: 'Lowest km' },
  { value: 'year', label: 'Newest year' },
];

const PRICES = [
  { value: '', label: 'Any price' },
  ...[5000, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 100000].map((n) => ({ value: String(n), label: `Up to $${(n / 1000).toLocaleString('en-AU')}k` })),
];

export default function Sales() {
  const [q, setQ] = useState('');
  const [pmax, setPmax] = useState('');
  const [make, setMake] = useState('');
  const [makes, setMakes] = useState<string[]>([]);
  const [sort, setSort] = useState('new');
  const [items, setItems] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (p = 1) => {
      setLoading(true);
      setError(null);
      try {
        const r = await api.get('sales', { q, make, pmax, sort, page: p, per_page: 20 });
        const list = listOf(r);
        setItems((prev) => (p === 1 ? list : [...prev, ...list]));
        setPage(p);
        setPages(Number(r?.pages ?? 1));
        setTotal(Number(r?.total ?? list.length));
        if (Array.isArray(r?.makes)) setMakes(r.makes.map((m: any) => (typeof m === 'string' ? m : String(pick(m, ['name', 'value', 'label'])))));
      } catch (e) {
        setError(errorText(e));
      } finally {
        setLoading(false);
      }
    },
    [q, make, pmax, sort],
  );

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, make, pmax]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: space.lg, paddingBottom: 64 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Cars for sale' }} />
      <Field value={q} onChangeText={setQ} placeholder="Search make, model, suburb…" returnKeyType="search" onSubmitEditing={() => load(1)} />
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.sm }}>
        <Select compact style={{ flex: 1 }} title="Make" accessibilityLabel="Make" options={[{ value: '', label: 'All makes' }, ...makes.map((m) => ({ value: m, label: m }))]} value={make} onChange={setMake} />
        <Select compact style={{ flex: 1 }} title="Maximum price" accessibilityLabel="Maximum price" options={PRICES} value={pmax} onChange={setPmax} />
      </View>
      <Select compact style={{ marginBottom: space.md }} title="Sort by" accessibilityLabel="Sort by" options={SORTS.map((o) => ({ ...o, label: `Sort: ${o.label}` }))} value={sort} onChange={setSort} />
      {error ? <Notice text={error} onRetry={() => load(1)} /> : null}
      {!loading ? <P muted style={{ marginBottom: space.sm }}>{total} cars</P> : null}
      {!loading && items.length === 0 && !error ? <Empty icon="car-outline" title="No cars match" /> : null}
      {items.map((c) => {
        const photo = c.photos?.[0]?.url;
        return (
          <Card key={String(c.id)} style={{ padding: 0, overflow: 'hidden' }} onPress={() => router.push({ pathname: '/sales/[id]', params: { id: String(c.id) } })}>
            {photo ? <Image source={{ uri: String(photo) }} style={{ width: '100%', height: 180 }} resizeMode="cover" /> : null}
            <View style={{ padding: space.lg }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, flex: 1 }}>
                  {String(c.title)}
                </Text>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.magenta }}>{c.price_text || money(c.price)}</Text>
              </View>
              <P muted>{[c.odometer ? `${Number(c.odometer).toLocaleString('en-AU')} km` : '', c.transmission, c.suburb].filter(Boolean).join(' · ')}</P>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                {c.status === 'sold' ? <Badge text="Sold" kind="dark" /> : null}
                {c.service_records ? <Badge text={`${c.service_records} service records`} kind="magenta" /> : null}
                {c.verified ? <Badge text="Verified owner" kind="ok" /> : null}
                {c.demo ? <Badge text="Example" kind="warn" /> : null}
              </View>
            </View>
          </Card>
        );
      })}
      {loading ? <Loading /> : null}
      {!loading && page < pages ? <Button title="Show more" kind="outline" onPress={() => load(page + 1)} /> : null}
      <View style={{ borderRadius: radius.lg, height: 1 }} />
    </ScrollView>
  );
}
