import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { Map, MapHandle, MapLine, MapMarker } from '../components/Map';
import { Badge, Button, Card, Empty, Field, H2, Label, Loading, Notice, P, Plate, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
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
  const { config } = useAuth();
  const pickMap = useRef<MapHandle>(null);
  const home = config?.map?.lat ? { lat: Number(config.map.lat), lng: Number(config.map.lng), zoom: Number(config.map.zoom) || 12 } : null;
  const has = (lat: any, lng: any) => lat !== null && lat !== undefined && lng !== null && lng !== undefined;

  // Where each stolen car was last seen (or last known), and its trail of sightings.
  const { markers, lines } = useMemo(() => {
    const mk: MapMarker[] = [];
    const ln: MapLine[] = [];
    for (const v of items) {
      const desc = [v.year, v.colour, v.make, v.model].filter(Boolean).join(' ');
      const seen: any[] = (v.sightings ?? []).filter((x: any) => has(x.lat, x.lng));
      const last = seen[0];
      if (last) mk.push({ id: String(v.report_id), lat: Number(last.lat), lng: Number(last.lng), title: `${v.rego} · ${v.state}`, sub: `${desc}\nLast seen ${ago(last.seen_at)}`, kind: 'stolen' });
      else if (has(v.lat, v.lng)) mk.push({ id: String(v.report_id), lat: Number(v.lat), lng: Number(v.lng), title: `${v.rego} · ${v.state}`, sub: `${desc}\nLast known location`, kind: 'stolen' });
      seen.slice(1).forEach((x: any) => mk.push({ id: `${v.report_id}-${x.id}`, lat: Number(x.lat), lng: Number(x.lng), title: `${v.rego} · ${v.state}`, sub: `Seen ${ago(x.seen_at)}`, kind: 'sighting' }));
      const trail: [number, number][] = seen.map((x: any) => [Number(x.lat), Number(x.lng)] as [number, number]).reverse();
      if (!seen.length && has(v.lat, v.lng)) trail.unshift([Number(v.lat), Number(v.lng)]);
      else if (has(v.lat, v.lng)) trail.unshift([Number(v.lat), Number(v.lng)]);
      if (trail.length > 1) ln.push({ points: trail });
    }
    return { markers: mk, lines: ln };
  }, [items]);

  const locate = async () => {
    const r = await currentPosition();
    if ('error' in r) setMsg({ kind: 'warn', text: r.error });
    else {
      setWhere(r);
      pickMap.current?.setPick(r.lat, r.lng);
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
    if (!where) return setMsg({ kind: 'warn', text: 'Tap the map where you saw it, or tap "Use where I am now", so the owner and police know where it was.' });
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
      {items.length ? (
        <>
          <Map center={home} markers={markers} lines={lines} height={300} style={{ marginBottom: space.sm }} />
          <P muted style={{ fontSize: 13, marginBottom: space.md }}>
            Big pins show where each car was last seen. Small dark pins and the dashed line show earlier sightings. Tap a pin for details.
          </P>
        </>
      ) : null}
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
                title={`Last seen ${ago(last.seen_at)}: directions`}
                kind="plain"
                icon="location-outline"
                onPress={() => Linking.openURL(`geo:${last.lat},${last.lng}?q=${last.lat},${last.lng}`)}
              />
            ) : v.lat !== null && v.lat !== undefined ? (
              <Button title="Last known location: directions" kind="plain" icon="location-outline" onPress={() => Linking.openURL(`geo:${v.lat},${v.lng}?q=${v.lat},${v.lng}`)} />
            ) : null}
            <View style={{ height: space.sm }} />
            {open === id ? (
              <>
                <Label>Where did you see it?</Label>
                <Map
                  ref={pickMap}
                  center={
                    last && has(last.lat, last.lng)
                      ? { lat: Number(last.lat), lng: Number(last.lng), zoom: 14 }
                      : has(v.lat, v.lng)
                        ? { lat: Number(v.lat), lng: Number(v.lng), zoom: 14 }
                        : home
                  }
                  pick={where}
                  onPick={(p) => {
                    setWhere(p);
                    setMsg(null);
                  }}
                  height={260}
                  style={{ marginBottom: space.xs }}
                />
                <P muted style={{ fontSize: 13, marginBottom: space.sm }}>
                  {where ? 'Pin placed. Drag it or tap the map to move it.' : 'Tap the map where you saw it, or use your current location.'}
                </P>
                <Button title={where ? 'Move pin to where I am now' : 'Use where I am now'} kind="dark" icon="locate" onPress={locate} />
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
