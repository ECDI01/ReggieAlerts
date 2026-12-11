import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { LineChart } from '../../components/LineChart';
import { Button, Card, Choice, Field, H2, Loading, Notice, P, Row, Screen, Toggle } from '../../components/ui';
import { PERIODS, economyPoints, pricePoints, series, type Period } from '../../lib/fuelStats';
import { api, errorText } from '../../lib/api';
import { money, niceDate, toIsoDate, today } from '../../lib/helpers';
import { useLoad } from '../../lib/useLoad';
import { colors, radius, space } from '../../lib/theme';

export default function Fuel() {
  const { vid } = useLocalSearchParams<{ vid: string }>();
  const { data, loading, error, reload, refresh, refreshing } = useLoad(() => api.get(`vehicles/${vid}/fuel`), [vid]);
  const [f, setF] = useState({ date: today(), litres: '', cost: '', odometer: '' });
  const [full, setFull] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const items: any[] = data?.fuel ?? [];
  const [period, setPeriod] = useState<Period>('month');
  const p = PERIODS.find((x) => x.value === period)!;
  const eco = useMemo(() => series(economyPoints(items), period), [items, period]);
  const price = useMemo(() => series(pricePoints(items), period), [items, period]);
  const change = (a: number | null, b: number | null, unit: string, fmt: (v: number) => string) =>
    a === null ? `No fill-ups ${p.now.toLowerCase()} yet.` : `${p.now}: ${fmt(a)} ${unit}${b !== null ? ` (${p.before.toLowerCase()}: ${fmt(b)})` : ''}`;

  const add = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post(`vehicles/${vid}/fuel`, { ...f, date: toIsoDate(f.date), full: full ? 1 : 0 });
      setF({ date: today(), litres: '', cost: '', odometer: '' });
      reload();
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = (row: any) =>
    Alert.alert('Delete this fill-up?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => api.del(`fuel/${row.id}`).then(() => reload()).catch((e) => setMsg(errorText(e))) },
    ]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: 'Fuel' }} />
      <Card>
        <H2>Add a fill-up</H2>
        <Field label="Date" value={f.date} onChangeText={set('date')} placeholder="DD-MM-YYYY" />
        <Field label="Odometer (km)" value={f.odometer} onChangeText={set('odometer')} keyboardType="number-pad" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Litres" value={f.litres} onChangeText={set('litres')} keyboardType="decimal-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Cost $" value={f.cost} onChangeText={set('cost')} keyboardType="decimal-pad" /></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.md }}>
          <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>Filled the tank (for fuel economy)</Text>
          <Toggle value={full} onValueChange={setFull} />
        </View>
        {msg ? <Notice text={msg} /> : null}
        <Button title="Save fill-up" onPress={add} busy={busy} disabled={!f.odometer || !f.litres} />
      </Card>
      {loading ? <Loading /> : null}
      {error ? <Notice text={error} onRetry={reload} /> : null}
      {items.length ? (
        <>
          <Choice options={PERIODS.map((x) => ({ value: x.value, label: x.label }))} value={period} onChange={(v) => setPeriod(v as Period)} />
          <Card>
            <H2>Fuel economy (km per litre)</H2>
            <P muted style={{ marginBottom: space.sm }}>{change(eco.nowAvg, eco.beforeAvg, 'km/L', (v) => v.toFixed(1))}</P>
            <LineChart labels={eco.labels} now={eco.now} before={eco.before} nowLabel={p.now} beforeLabel={p.before} format={(v) => v.toFixed(1)} />
            <P muted style={{ fontSize: 12, marginTop: space.sm }}>Every fill-up and top-up: km since the last one ÷ litres put in. Most accurate when you fill the tank.</P>
          </Card>
          <Card>
            <H2>Fuel price (per litre)</H2>
            <P muted style={{ marginBottom: space.sm }}>{change(price.nowAvg, price.beforeAvg, 'a litre', (v) => `$${v.toFixed(2)}`)}</P>
            <LineChart labels={price.labels} now={price.now} before={price.before} nowLabel={p.now} beforeLabel={p.before} format={(v) => `$${v.toFixed(2)}`} />
            <P muted style={{ fontSize: 12, marginTop: space.sm }}>Cost ÷ litres for each fill-up.</P>
          </Card>
        </>
      ) : null}
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: items.length ? 1 : 0, borderColor: colors.line }}>
        {items.map((r) => (
          <Row
            key={String(r.id)}
            icon="water-outline"
            title={`${r.litres} L · ${money(r.cost)}${Number(r.litres) > 0 && Number(r.cost) > 0 ? ` · $${(Number(r.cost) / Number(r.litres)).toFixed(2)}/L` : ''}`}
            sub={[niceDate(r.date), `${Number(r.odometer).toLocaleString('en-AU')} km`, r.full ? 'full tank' : ''].filter(Boolean).join(' · ')}
            onPress={() => remove(r)}
          />
        ))}
      </View>
    </Screen>
  );
}
