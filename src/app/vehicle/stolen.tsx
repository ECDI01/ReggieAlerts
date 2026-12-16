import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { Map } from '../../components/Map';
import { mapOn } from '../../lib/police';
import { hasTrack, trackOf } from '../../lib/track';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Field, H2, Label, Loading, Notice, P, Screen, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ago, niceDate, toIsoDate } from '../../lib/helpers';
import { currentPosition } from '../../lib/location';
import { useLoad } from '../../lib/useLoad';
import { colors, radius, space } from '../../lib/theme';

/** Report my car stolen, update the report, or close it. */
export default function MyCarStolen() {
  const { vid } = useLocalSearchParams<{ vid: string }>();
  const { refreshMe, config, me } = useAuth();
  const vstate = String((me?.vehicles ?? []).find((x: any) => String(x.id) === String(vid))?.state ?? 'QLD');
  const { data, loading, reload } = useLoad(() => api.get(`vehicles/${vid}/stolen`), [vid]);
  const report = data?.report ?? null;
  const [f, setF] = useState({ police_ref: '', notes: '', last_seen_at: '', suburb: '', city: '', place_state: '' });
  const [ack, setAck] = useState(false);
  const [where, setWhere] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | 'warn'; text: string } | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (report) setF({ police_ref: report.police_ref ?? '', notes: report.notes ?? '', last_seen_at: '', suburb: report.suburb ?? '', city: report.city ?? '', place_state: report.place_state ?? '' });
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
  const body = { ...f, place_state: f.place_state || vstate, last_seen_at: toIsoDate(f.last_seen_at), police_ack: ack ? 1 : 0, lat: where?.lat, lng: where?.lng };

  const placeFields = (
    <>
      <Field label="Suburb taken or last seen" value={f.suburb} onChangeText={set('suburb')} placeholder="e.g. Smithfield" />
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
        <View style={{ flex: 2 }}>
          <Field label="City or town" value={f.city} onChangeText={set('city')} placeholder="e.g. Cairns" />
        </View>
        <View style={{ flex: 1, marginBottom: space.md }}>
          <Label>State</Label>
          <Select
            compact
            kind="primary"
            title="State"
            accessibilityLabel="State"
            options={['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT'].map((x) => ({ value: x, label: x }))}
            value={f.place_state || vstate}
            onChange={set('place_state')}
          />
        </View>
      </View>
      <P muted style={{ fontSize: 13, marginTop: -6, marginBottom: space.md }}>Helps people find your car when they search stolen vehicles by area.</P>
    </>
  );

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
          {hasTrack(report) ? (
            <Card>
              <H2>{(report.sightings ?? []).length ? `Sightings (${report.sightings.length})` : 'Last known location'}</H2>
              {mapOn(config) ? <Map {...trackOf(report, 'mine', 'Your car')} height={260} style={{ marginTop: space.sm, marginBottom: space.sm }} /> : null}
              {(report.sightings ?? []).map((s: any, i: number) => (
                <View key={s.id} style={{ flexDirection: 'row', gap: space.sm, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                  <View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 3, backgroundColor: '#0B0B0B', borderWidth: i ? 0 : 3, borderColor: colors.magenta }} />
                  <View style={{ flex: 1 }}>
                    <P style={{ fontWeight: '700' }}>{i ? `Seen ${ago(s.seen_at)}` : `Last seen ${ago(s.seen_at)}`}</P>
                    {s.note ? <P>{s.note}</P> : null}
                    {s.photo ? <Image source={{ uri: s.photo }} style={{ width: '100%', height: 150, borderRadius: radius.md, marginTop: 4 }} /> : null}
                  </View>
                </View>
              ))}
            </Card>
          ) : null}
          <Card>
            <H2>Update the report</H2>
            <Field label="Police reference" value={f.police_ref} onChangeText={set('police_ref')} />
            <Field label="Details" value={f.notes} onChangeText={set('notes')} multiline />
            {placeFields}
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
          <Field label="When was it last seen?" value={f.last_seen_at} onChangeText={set('last_seen_at')} placeholder="e.g. 01-12-2026 21:00" />
          <Button title={where ? 'Location added ✓' : "I'm where it was taken from"} kind="outline" icon="locate" onPress={locate} />
          <Field label="Anything that helps identify it" value={f.notes} onChangeText={set('notes')} multiline placeholder="Dents, stickers, roof racks…" />
          {placeFields}
          <Button title="Report stolen" kind="danger" icon="warning" busy={busy} disabled={!f.police_ref && !ack} onPress={() => call(`vehicles/${vid}/stolen`, body)} />
        </>
      )}
      <Button title="Back to car" kind="plain" onPress={() => router.back()} />
    </Screen>
  );
}
