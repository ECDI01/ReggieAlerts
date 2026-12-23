import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { BarChart } from '../../../components/BarChart';
import { Btn, Card, DateField, Empty, ErrorBox, Field, FormError, Icon, Loading, Screen, Section, Stat, Toggle } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { day, km, money, today } from '../../../lib/format';
import { C, F, S } from '../../../lib/theme';
import type { Fuel as FuelRow } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

/** L/100km for each full-tank fill since the last full tank (top-ups in between count). */
function economy(rows: FuelRow[]) {
  const asc = [...rows].sort((a, b) => a.odometer - b.odometer);
  const out: { date: string; value: number }[] = [];
  let lastFull: FuelRow | null = null;
  let litres = 0;
  for (const r of asc) {
    if (lastFull) litres += r.litres;
    if (r.full) {
      if (lastFull && r.odometer > lastFull.odometer && litres > 0) out.push({ date: r.date, value: Math.round((litres / (r.odometer - lastFull.odometer)) * 1000) / 10 });
      lastFull = r;
      litres = 0;
    }
  }
  return out;
}

export default function Fuel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload, refreshing, pull } = useLoad(() => api.get<{ fuel: FuelRow[] }>(`vehicles/${id}/fuel`), [id]);
  const rows = useMemo(() => data?.fuel ?? [], [data]);
  const econ = useMemo(() => economy(rows), [rows]);
  const [adding, setAdding] = useState(false);

  const spent = rows.reduce((n, r) => n + r.cost, 0);
  const litres = rows.reduce((n, r) => n + r.litres, 0);
  const avg = econ.length ? Math.round((econ.reduce((n, e) => n + e.value, 0) / econ.length) * 10) / 10 : null;
  const perL = litres > 0 ? spent / litres : null;

  const remove = (r: FuelRow) =>
    Alert.alert('Delete this fill-up?', `${day(r.date)} · ${r.litres} L`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`fuel/${r.id}`);
            reload();
          } catch (e) {
            Alert.alert('Could not delete', errorText(e));
          }
        },
      },
    ]);

  return (
    <Screen title="Fuel" back refreshing={refreshing} onRefresh={pull} footer={!adding ? <Btn label="Add a fill-up" icon="plus" onPress={() => setAdding(true)} /> : undefined}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}

      {adding ? (
        <AddFuel
          id={id}
          last={rows[0]}
          onDone={() => {
            setAdding(false);
            reload();
          }}
          onCancel={() => setAdding(false)}
        />
      ) : null}

      {data ? (
        rows.length ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
              <Stat label="Average" value={avg ? `${avg} L/100km` : ''} sub={avg ? undefined : 'Needs 2 full tanks'} />
              <Stat label="Spent" value={money(spent, false)} sub={`${Math.round(litres)} L`} />
              <Stat label="Per litre" value={perL ? `$${perL.toFixed(2)}` : ''} />
              <Stat label="Fill-ups" value={String(rows.length)} />
            </View>
            {econ.length > 1 ? (
              <Section title="Fuel economy (L/100km)">
                <Card>
                  <BarChart accessibilityLabel={`Fuel economy over your last ${Math.min(econ.length, 10)} full tanks`} points={econ.slice(-10).map((e) => ({ label: e.date.slice(8) + '/' + e.date.slice(5, 7), value: e.value }))} format={(n) => String(n)} />
                </Card>
              </Section>
            ) : null}
            <Section title="Fill-ups">
              <View>
                {rows.map((r) => (
                  <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, padding: S.md, borderBottomWidth: 1, borderBottomColor: C.line }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ fontWeight: '800', fontSize: F.body, color: C.text }}>
                        {day(r.date)} · {r.litres} L{r.full ? '' : ' (top-up)'}
                      </Text>
                      <Text style={{ fontSize: F.small, color: C.sub }}>
                        {km(r.odometer)} · {money(r.cost)}
                      </Text>
                    </View>
                    <Pressable accessibilityLabel="Delete fill-up" hitSlop={10} onPress={() => remove(r)}>
                      <Icon name="trash-2" size={18} color={C.faint} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </Section>
          </>
        ) : !adding ? (
          <Empty icon="droplet" title="No fill-ups yet" body="Add each fill-up to see your fuel economy and what you spend. Fill the tank to the top for the most accurate numbers." />
        ) : null
      ) : null}
    </Screen>
  );
}

function AddFuel({ id, last, onDone, onCancel }: { id: string; last?: FuelRow; onDone: () => void; onCancel: () => void }) {
  const [date, setDate] = useState(today());
  const [odo, setOdo] = useState('');
  const [litres, setLitres] = useState('');
  const [cost, setCost] = useState('');
  const [full, setFull] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    const o = parseInt(odo.replace(/\D/g, ''), 10);
    if (!o) return setErr('Enter the odometer reading.');
    if (last && o <= last.odometer && date >= last.date) return setErr(`That's not more than your last reading (${km(last.odometer)}).`);
    if (!parseFloat(litres)) return setErr('Enter how many litres.');
    setBusy(true);
    setErr('');
    try {
      await api.post(`vehicles/${id}/fuel`, { date, odometer: o, litres: parseFloat(litres), cost: parseFloat(cost.replace(/[^0-9.]/g, '')) || 0, full: full ? 1 : 0 });
      onDone();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>New fill-up</Text>
      <DateField label="Date" value={date} onChange={setDate} />
      <Field label="Odometer" value={odo} onChangeText={setOdo} keyboardType="number-pad" placeholder={last ? `Last: ${last.odometer}` : 'km'} />
      <View style={{ flexDirection: 'row', gap: S.md }}>
        <View style={{ flex: 1 }}>
          <Field label="Litres" value={litres} onChangeText={setLitres} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Total cost" value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="$" />
        </View>
      </View>
      <Toggle label="Filled to the top" hint="Off for a top-up. Economy is worked out between full tanks." value={full} onChange={setFull} />
      <FormError message={err} />
      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <Btn label="Save" busy={busy} onPress={save} style={{ flex: 1 }} />
        <Btn kind="line" label="Cancel" onPress={onCancel} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}
