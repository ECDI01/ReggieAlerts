import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Button, Card, Field, H2, Loading, Notice, Row, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { money, niceDate, today } from '../../lib/helpers';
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

  const add = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post(`vehicles/${vid}/fuel`, { ...f, full: full ? 1 : 0 });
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
        <Field label="Date" value={f.date} onChangeText={set('date')} placeholder="YYYY-MM-DD" />
        <Field label="Odometer (km)" value={f.odometer} onChangeText={set('odometer')} keyboardType="number-pad" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Litres" value={f.litres} onChangeText={set('litres')} keyboardType="decimal-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Cost $" value={f.cost} onChangeText={set('cost')} keyboardType="decimal-pad" /></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.md }}>
          <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>Filled the tank (for fuel economy)</Text>
          <Switch value={full} onValueChange={setFull} trackColor={{ true: colors.magenta }} />
        </View>
        {msg ? <Notice text={msg} /> : null}
        <Button title="Save fill-up" onPress={add} busy={busy} disabled={!f.odometer || !f.litres} />
      </Card>
      {loading ? <Loading /> : null}
      {error ? <Notice text={error} onRetry={reload} /> : null}
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: items.length ? 1 : 0, borderColor: colors.line }}>
        {items.map((r) => (
          <Row
            key={String(r.id)}
            icon="water-outline"
            title={`${r.litres} L · ${money(r.cost)}`}
            sub={[niceDate(r.date), `${Number(r.odometer).toLocaleString('en-AU')} km`, r.full ? 'full tank' : ''].filter(Boolean).join(' · ')}
            onPress={() => remove(r)}
          />
        ))}
      </View>
    </Screen>
  );
}
