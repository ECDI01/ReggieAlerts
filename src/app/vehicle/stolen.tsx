import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Field, H2, Loading, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ago, niceDate } from '../../lib/helpers';
import { currentPosition } from '../../lib/location';
import { useLoad } from '../../lib/useLoad';
import { colors, space } from '../../lib/theme';

/** Report my car stolen, update the report, or close it. */
export default function MyCarStolen() {
  const { vid } = useLocalSearchParams<{ vid: string }>();
  const { refreshMe } = useAuth();
  const { data, loading, reload } = useLoad(() => api.get(`vehicles/${vid}/stolen`), [vid]);
  const report = data?.report ?? null;
  const [f, setF] = useState({ police_ref: '', notes: '', last_seen_at: '' });
  const [ack, setAck] = useState(false);
  const [where, setWhere] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | 'warn'; text: string } | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (report) setF({ police_ref: report.police_ref ?? '', notes: report.notes ?? '', last_seen_at: '' });
  }, [report?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const call = async (path: string, body: any) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post(path, body);
      setMsg({ kind: 'ok', text: r?.message ?? 'Saved.' });
      refreshMe();
      reload();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const locate = async () => {
    const r = await currentPosition();
    if ('error' in r) setMsg({ kind: 'warn', text: r.error });
    else setWhere(r);
  };

  const close = () =>
    Alert.alert('Close your stolen report?', 'It comes off the public map.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Got it back', onPress: () => call(`vehicles/${vid}/stolen/close`, { outcome: 'recovered' }) },
      { text: 'Report was a mistake', onPress: () => call(`vehicles/${vid}/stolen/close`, { outcome: 'cancelled' }) },
    ]);

  if (loading) return <Loading />;
  const body = { ...f, police_ack: ack ? 1 : 0, lat: where?.lat, lng: where?.lng };

  return (
    <Screen>
      <Stack.Screen options={{ title: report ? 'Stolen report' : 'Report stolen' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      {report ? (
        <>
          <Card>
            <H2>On the public stolen map</H2>
            <P muted>Reported {niceDate(report.created)}{report.last_seen ? ` · last seen ${niceDate(report.last_seen)}` : ''}</P>
            <P muted style={{ marginTop: space.sm }}>Every sighting goes to Messages and your phone.</P>
          </Card>
          {(report.sightings ?? []).length ? (
            <Card>
              <H2>Sightings</H2>
              {report.sightings.map((s: any) => (
                <View key={s.id} style={{ paddingVertical: 6 }}>
                  <P style={{ fontWeight: '700' }}>{ago(s.seen_at)}</P>
                  {s.note ? <P>{s.note}</P> : null}
                  <Button title="Open in maps" kind="plain" icon="location-outline" onPress={() => Linking.openURL(`geo:${s.lat},${s.lng}?q=${s.lat},${s.lng}`)} />
                </View>
              ))}
            </Card>
          ) : null}
          <Card>
            <H2>Update the report</H2>
            <Field label="Police reference" value={f.police_ref} onChangeText={set('police_ref')} />
            <Field label="Details" value={f.notes} onChangeText={set('notes')} multiline />
            <Button title={where ? 'New location added ✓' : 'Set last seen to where I am now'} kind="outline" icon="locate" onPress={locate} />
            <Button title="Save update" busy={busy} onPress={() => call(`vehicles/${vid}/stolen/update`, body)} />
          </Card>
          <Button title="Close the report" kind="dark" icon="checkmark-circle" onPress={close} />
        </>
      ) : (
        <>
          <Notice kind="warn" text="Report it to police first: Policelink 131 444, or 000 if it's happening now. Then post it here so people can look out for it." />
          <Field label="Police reference (if you have one)" value={f.police_ref} onChangeText={set('police_ref')} />
          {!f.police_ref ? (
            <Pressable onPress={() => setAck(!ack)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: space.md }}>
              <Ionicons name={ack ? 'checkbox' : 'square-outline'} size={22} color={colors.magenta} />
              <Text style={{ flex: 1, fontSize: 14, color: colors.text }}>I have reported it to police, or will do so now.</Text>
            </Pressable>
          ) : null}
          <Field label="When was it last seen?" value={f.last_seen_at} onChangeText={set('last_seen_at')} placeholder="e.g. 2026-12-01 21:00" />
          <Button title={where ? 'Location added ✓' : "I'm where it was taken from"} kind="outline" icon="locate" onPress={locate} />
          <Field label="Anything that helps identify it" value={f.notes} onChangeText={set('notes')} multiline placeholder="Dents, stickers, roof racks…" />
          <Button title="Report stolen" kind="danger" icon="warning" busy={busy} disabled={!f.police_ref && !ack} onPress={() => call(`vehicles/${vid}/stolen`, body)} />
        </>
      )}
      <Button title="Back to car" kind="plain" onPress={() => router.back()} />
    </Screen>
  );
}
