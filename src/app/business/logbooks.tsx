import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Card, Choice, Empty, Field, H2, Label, Loading, Notice, P, Plate, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { STATES_FALLBACK, toOptions } from '../../lib/helpers';
import { useLoad } from '../../lib/useLoad';
import { space } from '../../lib/theme';

/**
 * Customer logbooks (for businesses with a live listing): ask a car owner for
 * access by plate, then add services and repairs they accept.
 */
export default function CustomerLogbooks() {
  const { config } = useAuth();
  const states = toOptions(config?.states?.length ? config.states : STATES_FALLBACK);
  const { data, loading, error, reload, refresh, refreshing } = useLoad(() => api.get('workshop/me'));
  const [f, setF] = useState({ rego: '', state: String(states[0]?.value ?? 'QLD'), note: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const request = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post('workshop/request', { ...f, rego: f.rego.replace(/\s+/g, '').toUpperCase() });
      setMsg({ kind: 'ok', text: r?.message ?? "Request sent. You'll get a notification when the owner allows it." });
      setF((p) => ({ ...p, rego: '', note: '' }));
      reload();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;
  if (error) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customer logbooks' }} />
        <Notice text={error} />
        <Button title="List your business" onPress={() => router.replace('/business')} />
      </Screen>
    );
  }
  const list: any[] = data?.vehicles ?? [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: 'Customer logbooks' }} />
      <P muted style={{ marginBottom: space.md }}>Entries you add show as {data?.business_name}.</P>
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <H2>Add to a customer's logbook</H2>
        <P muted style={{ marginBottom: space.md }}>Enter their plate. They get a notification to allow you, then you can add records.</P>
        <Field label="Plate" value={f.rego} onChangeText={(t) => setF({ ...f, rego: t.toUpperCase() })} autoCapitalize="characters" autoCorrect={false} />
        <Label>State</Label>
        <Choice options={states} value={f.state} onChange={(v: string) => setF({ ...f, state: v })} />
        <Field label="Note to the owner (optional)" value={f.note} onChangeText={(t) => setF({ ...f, note: t })} placeholder="Hi, it's Dave from your service on Tuesday" />
        <Button title="Send request" onPress={request} busy={busy} disabled={!f.rego} />
      </Card>
      <H2>Customers</H2>
      {list.length === 0 ? <Empty icon="people-outline" title="No customers yet" /> : null}
      {list.map((v) => (
        <Card
          key={String(v.access_id)}
          onPress={v.vehicle_id ? () => router.push({ pathname: '/business/logbook/[vid]', params: { vid: String(v.vehicle_id), rego: v.rego } }) : undefined}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Plate text={String(v.rego)} state={String(v.state)} />
            {v.status === 'approved' ? <Badge text="Allowed" kind="ok" /> : v.status === 'declined' ? <Badge text="Declined" kind="danger" /> : <Badge text="Waiting for owner" kind="warn" />}
          </View>
          {v.desc ? <P muted style={{ marginTop: 6 }}>{v.desc}</P> : null}
          {v.vehicle_id ? <P style={{ marginTop: 6, fontWeight: '700' }}>Tap to open the logbook</P> : null}
        </Card>
      ))}
    </Screen>
  );
}
