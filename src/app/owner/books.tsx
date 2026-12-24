import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Btn, Chips, Empty, ErrorBox, Loading, Screen, Section, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { openPrivateFile } from '../../lib/files';
import { dateLabel, money, type Ledger } from '../../lib/owner';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

const SHOW = [
  { value: 'all', label: 'All' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expenses' },
  { value: 'noreceipt', label: 'No receipt' },
];

export default function Books() {
  const [fy, setFy] = useState('');
  const [show, setShow] = useState('all');
  const [busy, setBusy] = useState(false);
  const led = useLoad<Ledger>(() => api.get('biz/ledger', fy ? { fy } : undefined), [fy]);
  useFocusEffect(
    useCallback(() => {
      led.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  if (led.loading && !led.data) return <Screen back title="Books"><Loading /></Screen>;
  if (led.error || !led.data) return <Screen back title="Books"><ErrorBox message={led.error || 'Could not load.'} onRetry={led.reload} /></Screen>;
  const d = led.data;
  const list = d.entries.filter((e) => (show === 'all' ? true : show === 'noreceipt' ? e.type === 'expense' && !e.receipt : e.type === show));
  const exportCsv = async () => {
    setBusy(true);
    try {
      await openPrivateFile(`biz/export?fy=${d.fy}`, `reggie-books-${d.label.replace(/[^0-9-]/g, '')}.csv`, 'text/csv');
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      back
      title="Books"
      refreshing={led.refreshing}
      onRefresh={led.pull}
      footer={<Btn icon="plus" label="Add income or expense" onPress={() => router.push({ pathname: '/owner/entry', params: { fy: String(d.fy) } })} />}
    >
      {d.years.length > 1 ? <Chips label="Financial year" options={d.years.map((y) => ({ value: String(y.fy), label: y.label }))} value={[String(d.fy)]} onChange={(v) => v[0] && setFy(v[0])} /> : <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{d.label}</Text>}
      <Chips options={SHOW} value={[show]} onChange={(v) => v[0] && setShow(v[0])} />
      <Section title={`${list.length} entr${list.length === 1 ? 'y' : 'ies'}`} right={<Btn small kind="line" icon="download" label="Export CSV" busy={busy} onPress={exportCsv} />}>
        {list.length ? (
          <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line }}>
            {list.map((e, i) => (
              <Pressable key={e.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/owner/entry', params: { fy: String(d.fy), id: String(e.id) } })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, padding: S.md, borderTopWidth: i ? 1 : 0, borderColor: C.line, backgroundColor: pressed ? C.hover : C.white })}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontWeight: '800', color: C.text }} numberOfLines={1}>{e.description}</Text>
                  <Text style={{ fontSize: F.small, color: C.sub }} numberOfLines={1}>
                    {dateLabel(e.date)} · {e.category}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                    {e.paid_by === 'personal' ? <Tag label="Your money" kind="black" /> : null}
                    {e.claim ? <Tag label="Home office" /> : null}
                    {e.type === 'expense' && !e.receipt ? <Tag label="No receipt" kind="red" /> : null}
                  </View>
                </View>
                <Text style={{ fontWeight: '900', fontSize: F.body, color: e.type === 'income' ? C.text : C.red }}>
                  {e.type === 'income' ? '+' : '−'}
                  {money(e.amount)}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Empty icon="book-open" title="Nothing here yet" body="Add each payment in or out, with a photo of the receipt." />
        )}
      </Section>
    </Screen>
  );
}
