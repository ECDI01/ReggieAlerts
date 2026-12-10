import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Stars } from '../../components/Stars';
import { Badge, Button, Card, Choice, Empty, Field, H2, Loading, Notice, P, Screen, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { listOf, toOptions } from '../../lib/helpers';
import { colors, space } from '../../lib/theme';

/** "Run a car business?" box. Shown in the third spot, under the second listing. */
function ListYourBusiness() {
  return (
    <Card style={{ backgroundColor: colors.charcoal, borderColor: colors.charcoal }}>
      <Text style={{ color: colors.white, fontWeight: '800', fontSize: 17 }}>Run a car business?</Text>
      <P style={{ color: '#CCCCCC', marginVertical: space.sm }}>Get listed on Reggie Alerts and reach local drivers.</P>
      <Button title="List your business" onPress={() => router.push('/business')} />
    </Card>
  );
}

export default function Directory() {
  const { signedIn, config } = useAuth();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const [cat, setCat] = useState('');
  const [saved, setSaved] = useState(false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<any[]>([]);
  const [pages, setPages] = useState(1);
  const [cats, setCats] = useState<{ value: string; label: string }[]>(toOptions(config?.directory?.categories));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (p = 1) => {
      setLoading(true);
      setError(null);
      try {
        const r = await api.get('directory', { q, loc, cat, saved: saved ? 1 : undefined, page: p, per_page: 20 });
        const list = listOf(r);
        setItems((prev) => (p === 1 ? list : [...prev, ...list]));
        setPages(Number(r?.pages ?? 1));
        setPage(p);
        if (Array.isArray(r?.categories)) {
          setCats(r.categories.filter((c: any) => c.count > 0 || c.key === cat).map((c: any) => ({ value: String(c.key), label: `${c.label} (${c.count})` })));
        }
      } catch (e) {
        setError(errorText(e));
      } finally {
        setLoading(false);
      }
    },
    [q, loc, cat, saved],
  );

  useEffect(() => {
    load(1);
    // Re-run when filters (not text) change; text searches run on submit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, saved]);

  return (
    <Screen>
      <Field value={q} onChangeText={setQ} placeholder="Search mechanics, tyres, detailing…" returnKeyType="search" onSubmitEditing={() => load(1)} />
      <Field value={loc} onChangeText={setLoc} placeholder="Suburb or postcode (optional)" returnKeyType="search" onSubmitEditing={() => load(1)} />
      <Select
        options={[{ value: '', label: 'All services' }, ...cats]}
        value={cat}
        onChange={setCat}
        title="Choose a service"
        accessibilityLabel="Service"
        kind="primary"
        style={{ marginBottom: space.md }}
      />
      {signedIn ? (
        <Choice options={[{ value: '0', label: 'Everyone' }, { value: '1', label: 'My saved' }]} value={saved ? '1' : '0'} onChange={(v: string) => setSaved(v === '1')} />
      ) : null}
      {error ? <Notice text={error} onRetry={() => load(1)} /> : null}
      {!loading && items.length === 0 && !error ? <Empty icon="construct-outline" title="No businesses found" text="Try a different search or category." /> : null}
      {items.map((b, i) => {
        const rating = Number(b.rating || 0);
        return (
          <React.Fragment key={String(b.id)}>
          <Card onPress={() => router.push({ pathname: '/directory/[id]', params: { id: String(b.id) } })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <H2 style={{ flex: 1 }}>{String(b.name)}</H2>
              {b.featured ? <Badge text="Featured" kind="magenta" /> : b.claimed ? <Badge text="Claimed" kind="ok" /> : null}
              {b.saved ? <Badge text="Saved" /> : null}
            </View>
            <P muted>{[b.cat_label, b.suburb].filter(Boolean).join(' · ')}</P>
            {rating > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                <Stars rating={rating} />
                <Text style={{ color: colors.muted, fontSize: 13 }}>
                  {rating.toFixed(1)} {b.rating_count ? `(${b.rating_count})` : ''}
                </Text>
              </View>
            ) : null}
          </Card>
          {i === 1 ? <ListYourBusiness /> : null}
          </React.Fragment>
        );
      })}
      {!loading && items.length < 2 ? <ListYourBusiness /> : null}
      {loading ? <Loading /> : null}
      {!loading && page < pages ? <Button title="Show more" kind="outline" onPress={() => load(page + 1)} /> : null}
    </Screen>
  );
}
