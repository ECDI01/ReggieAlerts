import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { Badge, Button, Card, Empty, Field, H2, Loading, Notice, P, Plate, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { ago, niceDate } from '../lib/helpers';
import { currentPosition } from '../lib/location';
import { useLoad } from '../lib/useLoad';
import { radius, space } from '../lib/theme';

/** Stolen vehicles, and reporting a sighting (needs where you saw it). */
export default function StolenList() {
  const { sighting } = useLocalSearchParams<{ sighting?: string }>();
  const { data, loading, error, reload, refresh, refreshing } = useLoad(() => api.get('stolen'));
  const items: any[] = data?.reports ?? [];
  const [open, setOpen] = useState<string | null>(sighting ?? null);
  const [note, setNote] = useState('');
  const [where, setWhere] = useState<{ lat: number; lng: number } | null>(null);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | 'warn'; text: string } | null>(null);

  const locate = async () => {
    const r = await currentPosition();
    if ('error' in r) setMsg({ kind: 'warn', text: r.error });
    else {
      setWhere(r);
      setMsg(null);
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    const r = perm.granted
      ? await ImagePicker.launchCameraAsync({ quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!r.canceled && r.assets?.[0]) setPhoto(r.assets[0]);
  };

  const report = async (id: string) => {
    if (!where) return setMsg({ kind: 'warn', text: 'Tap "Use where I am now" so the owner and police know where it was.' });
    setBusy(true);
    setMsg(null);
    try {
      const fields = { lat: where.lat, lng: where.lng, note, seen_at: '' };
      const r = photo
        ? await api.form(`stolen/${id}/sighting`, fields, [['photo', { uri: photo.uri, name: photo.fileName ?? 'sighting.jpg', type: photo.mimeType ?? 'image/jpeg' }]])
        : await api.post(`stolen/${id}/sighting`, fields);
      setMsg({ kind: 'ok', text: r?.message ?? 'Sighting posted. The owner has been told.' });
      setOpen(null);
      setNote('');
      setWhere(null);
      setPhoto(null);
      reload();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: 'Stolen vehicles' }} />
      <Notice kind="warn" text="Never approach a stolen car or the people in it. If it's happening now, call 000." />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      {loading ? <Loading /> : null}
      {error ? <Notice text={error} onRetry={reload} /> : null}
      {!loading && !error && items.length === 0 ? <Empty icon="shield-checkmark-outline" title="No stolen vehicles reported" /> : null}
      {items.map((v) => {
        const id = String(v.report_id);
        const last = v.sightings?.[0];
        return (
          <Card key={id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Plate text={`${v.rego} · ${v.state}`} />
              {v.demo ? <Badge text="Example" kind="warn" /> : <Badge text="Stolen" kind="danger" />}
            </View>
            {v.photo ? <Image source={{ uri: v.photo }} style={{ width: '100%', height: 170, borderRadius: radius.md, marginTop: space.md }} /> : null}
            <H2 style={{ marginTop: space.sm }}>{[v.year, v.colour, v.make, v.model].filter(Boolean).join(' ')}</H2>
            <P muted>Reported {niceDate(v.reported)}{v.last_seen ? ` · last seen ${niceDate(v.last_seen)}` : ''}</P>
            {Array.isArray(v.features) && v.features.length ? <P muted>{v.features.join(' · ')}</P> : null}
            {v.notes ? <P style={{ marginTop: 6 }}>{v.notes}</P> : null}
            {last ? (
              <Button
                title={`Last sighting ${ago(last.seen_at)}: open map`}
                kind="plain"
                icon="location-outline"
                onPress={() => Linking.openURL(`geo:${last.lat},${last.lng}?q=${last.lat},${last.lng}`)}
              />
            ) : v.lat !== null && v.lat !== undefined ? (
              <Button title="Last known location: open map" kind="plain" icon="location-outline" onPress={() => Linking.openURL(`geo:${v.lat},${v.lng}?q=${v.lat},${v.lng}`)} />
            ) : null}
            <View style={{ height: space.sm }} />
            {open === id ? (
              <>
                <Button title={where ? 'Location added ✓' : 'Use where I am now'} kind={where ? 'outline' : 'dark'} icon="locate" onPress={locate} />
                <Field label="Anything else? (optional)" value={note} onChangeText={setNote} multiline placeholder="Which way it was heading, who was in it…" />
                <Button title={photo ? 'Photo added ✓' : 'Add a photo (optional)'} kind="outline" icon="camera-outline" onPress={takePhoto} />
                <P muted style={{ fontSize: 12, marginBottom: space.sm }}>Please don't include people's faces.</P>
                <Button title="Send sighting" onPress={() => report(id)} busy={busy} />
                <Button title="Cancel" kind="plain" onPress={() => setOpen(null)} />
              </>
            ) : (
              <Button title="I've seen this car" kind="dark" icon="eye" onPress={() => setOpen(id)} />
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
