import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { Map, MapHandle } from '../components/Map';
import { placeText, StolenQuery, StolenSearch } from '../components/StolenSearch';
import { Badge, Button, Card, Empty, Field, H2, Label, Loading, Notice, P, Plate, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ago, niceDate } from '../lib/helpers';
import { hasTrack, trackOf } from '../lib/track';
import { currentPosition } from '../lib/location';
import { callPolice, mapOn, stolenSettings } from '../lib/police';
import { useLoad } from '../lib/useLoad';
import { colors, radius, space } from '../lib/theme';

/** Stolen vehicles, and reporting a sighting (needs where you saw it). */
export default function StolenList() {
  const { sighting } = useLocalSearchParams<{ sighting?: string }>();
  const [query, setQuery] = useState<StolenQuery>({});
  const { data, loading, error, reload, refresh, refreshing } = useLoad(() => api.get('stolen', query), [JSON.stringify(query)]);
  const searched = Object.keys(query).length > 0;
  const emptyTitle = searched ? 'No stolen vehicles in this area' : 'No stolen vehicles reported';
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

  // Every car's last-seen eye, earlier sightings and trail, for the big map.
  const { markers, lines } = useMemo(() => {
    const all = items.map((v) => trackOf(v, String(v.report_id)));
    return { markers: all.flatMap((t) => t.markers), lines: all.flatMap((t) => t.lines) };
  }, [items]);
  const [shown, setShown] = useState<string | null>(null);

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

  // Map switched off on the website: details and police report number only; sightings go to police by phone.
  const police = stolenSettings(config);
  if (!mapOn(config, data)) {
    return (
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <Stack.Screen options={{ title: 'Stolen vehicles' }} />
        <Notice
          kind="warn"
          text={`Never approach a stolen car or the people in it. If it's happening now, call 000. Otherwise call ${police.label} on ${police.show} and quote the police report number.`}
        />
        <StolenSearch onSearch={setQuery} note={data?.note} />
        {loading ? <Loading /> : null}
        {error ? <Notice text={error} onRetry={reload} /> : null}
        {!loading && !error && items.length === 0 ? <Empty icon="shield-checkmark-outline" title={emptyTitle} text={searched ? 'Try a wider distance or clear the search.' : undefined} /> : null}
        {items.map((v) => (
          <Card key={String(v.report_id)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Plate text={String(v.rego)} state={String(v.state)} />
              {v.demo ? <Badge text="Example" kind="warn" /> : <Badge text="Stolen" kind="danger" />}
            </View>
            {v.photo ? <Image source={{ uri: v.photo }} style={{ width: '100%', height: 170, borderRadius: radius.md, marginTop: space.md }} /> : null}
            <H2 style={{ marginTop: space.sm }}>{[v.year, v.colour, v.make, v.model].filter(Boolean).join(' ')}</H2>
            <P muted>Reported stolen {niceDate(v.reported)}</P>
            {placeText(v) ? <P muted>{placeText(v)}</P> : null}
            {v.police_ref ? (
              <P style={{ marginTop: 6 }}>
                Police report number: <P style={{ fontWeight: '800' }}>{String(v.police_ref)}</P>
              </P>
            ) : null}
            {Array.isArray(v.features) && v.features.length ? <P muted>{v.features.join(' · ')}</P> : null}
            {v.notes ? <P style={{ marginTop: 6 }}>{v.notes}</P> : null}
            <View style={{ height: space.sm }} />
            <Button title="Report a sighting" kind="danger" icon="call" onPress={() => callPolice(config)} />
          </Card>
        ))}
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: 'Stolen vehicles' }} />
      <Notice kind="warn" text="Never approach a stolen car or the people in it. If it's happening now, call 000." />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <StolenSearch onSearch={setQuery} note={data?.note} />
      {loading ? <Loading /> : null}
      {error ? <Notice text={error} onRetry={reload} /> : null}
      {!loading && !error && items.length === 0 ? <Empty icon="shield-checkmark-outline" title={emptyTitle} text={searched ? 'Try a wider distance or clear the search.' : undefined} /> : null}
      {items.length ? (
        <>
          <Map center={home} markers={markers} lines={lines} height={300} style={{ marginBottom: space.sm }} />
          <P muted style={{ fontSize: 13, marginBottom: space.md }}>
            The red circles show where each car was last seen. Small black dots and the dashed line show its earlier sightings. Tap one for details.
          </P>
        </>
      ) : null}
      {items.map((v) => {
        const id = String(v.report_id);
        const last = v.sightings?.[0];
        return (
          <Card key={id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Plate text={String(v.rego)} state={String(v.state)} />
              {v.demo ? <Badge text="Example" kind="warn" /> : <Badge text="Stolen" kind="danger" />}
            </View>
            {v.photo ? <Image source={{ uri: v.photo }} style={{ width: '100%', height: 170, borderRadius: radius.md, marginTop: space.md }} /> : null}
            <H2 style={{ marginTop: space.sm }}>{[v.year, v.colour, v.make, v.model].filter(Boolean).join(' ')}</H2>
            <P muted>Reported {niceDate(v.reported)}{v.last_seen ? ` · last seen ${niceDate(v.last_seen)}` : ''}</P>
            {placeText(v) ? <P muted>{placeText(v)}</P> : null}
            {Array.isArray(v.features) && v.features.length ? <P muted>{v.features.join(' · ')}</P> : null}
            {v.notes ? <P style={{ marginTop: 6 }}>{v.notes}</P> : null}
            {hasTrack(v) ? (
              <Button
                title={shown === id ? 'Hide map' : last ? `Last seen ${ago(last.seen_at)}: show on map` : 'Last known location: show on map'}
                kind="plain"
                icon="map-outline"
                onPress={() => setShown(shown === id ? null : id)}
              />
            ) : null}
            {shown === id ? (
              <>
                <Map {...trackOf(v, id)} height={260} style={{ marginBottom: space.sm }} />
                {(v.sightings ?? []).length ? (
                  <>
                    <Label>{`Sightings (${v.sightings.length})`}</Label>
                    {v.sightings.map((x: any, i: number) => (
                      <View key={x.id} style={{ flexDirection: 'row', gap: space.sm, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                        <View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 3, backgroundColor: '#0B0B0B', borderWidth: i ? 0 : 3, borderColor: colors.magenta }} />
                        <View style={{ flex: 1 }}>
                          <P style={{ fontWeight: '700' }}>{i ? `Seen ${ago(x.seen_at)}` : `Last seen ${ago(x.seen_at)}`}</P>
                          {x.note ? <P>{x.note}</P> : null}
                          {x.photo ? <Image source={{ uri: x.photo }} style={{ width: '100%', height: 150, borderRadius: radius.md, marginTop: 4 }} /> : null}
                        </View>
                      </View>
                    ))}
                  </>
                ) : (
                  <P muted>No sightings yet. The circle is the last known location.</P>
                )}
              </>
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
