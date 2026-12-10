import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { Badge, Button, Card, Choice, Field, H2, Label, Loading, Notice, P, Screen, Toggle } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { fromIsoMonth, toIsoMonth, toOptions } from '../../lib/helpers';
import { colors, radius, space } from '../../lib/theme';

type Photo = { id?: number; url: string; local?: ImagePicker.ImagePickerAsset };

/** Sell this car: create, edit, submit, and mark sold / take down / renew. */
export default function Sell() {
  const { vid } = useLocalSearchParams<{ vid: string }>();
  const { config } = useAuth();
  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState<any>(null);
  const [f, setF] = useState<Record<string, string>>({ price: '', price_type: 'negotiable', odometer: '', body: '', transmission: '', fuel: '', variant: '', suburb: '', postcode: '', description: '', phone: '', rego_expiry: '' });
  const [flags, setFlags] = useState({ show_phone: false, show_plate: false, share_logbook: true, share_costs: false, safety_cert: false });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const opts = info?.options ?? config?.sales ?? {};
  const L = info?.listing ?? null;

  const load = () =>
    api
      .get(`vehicles/${vid}/sale`)
      .then((r) => {
        setInfo(r);
        const l = r?.listing;
        if (l) {
          setF({
            price: l.price ? String(l.price) : '',
            price_type: l.price_type || 'negotiable',
            odometer: l.odometer ? String(l.odometer) : '',
            body: l.body || '',
            transmission: l.transmission || '',
            fuel: l.fuel || '',
            variant: l.variant || '',
            suburb: l.suburb || '',
            postcode: l.postcode || '',
            description: l.description || '',
            phone: l.phone || '',
            rego_expiry: fromIsoMonth(l.rego_expiry || ''),
          });
          setFlags({ show_phone: !!l.show_phone, show_plate: !!l.show_plate, share_logbook: !!l.share_logbook, share_costs: !!l.share_costs, safety_cert: !!l.safety_cert });
          setPhotos((l.photos ?? []).map((p: any) => ({ id: p.id, url: p.url })));
        } else if (r?.odometer) {
          setF((p) => ({ ...p, odometer: String(r.odometer) }));
        }
      })
      .catch((e) => setMsg({ kind: 'error', text: errorText(e) }))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vid]);

  const addPhotos = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: 12 });
    if (!r.canceled && r.assets) setPhotos((p) => [...p, ...r.assets.map((a) => ({ url: a.uri, local: a }))].slice(0, 12));
  };

  const save = async (action: 'save' | 'submit') => {
    setBusy(action);
    setMsg(null);
    try {
      const keep = photos.filter((p) => p.id).map((p) => p.id).join(',');
      const files = photos
        .filter((p) => p.local)
        .map((p, i) => ['photos[]', { uri: p.local!.uri, name: p.local!.fileName ?? `photo-${i + 1}.jpg`, type: p.local!.mimeType ?? 'image/jpeg' }] as [string, any]);
      const r = await api.form(`vehicles/${vid}/sale`, { ...f, rego_expiry: toIsoMonth(f.rego_expiry), ...flags, keep, action }, files);
      setMsg({ kind: 'ok', text: r?.message ?? 'Saved.' });
      await load();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const status = async (action: 'sold' | 'withdraw' | 'renew') => {
    setBusy(action);
    try {
      const r = await api.post(`sales/${L.id}/status`, { action });
      setMsg({ kind: 'ok', text: r?.message ?? 'Done.' });
      await load();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  if (loading) return <Loading />;
  if (info?.stolen) return <Screen><Notice kind="warn" text="This car is listed as stolen, so it can't be listed for sale." /></Screen>;
  const toggle = (k: keyof typeof flags, label: string) => (
    <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
      <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>{label}</Text>
      <Toggle value={flags[k]} onValueChange={(v) => setFlags((p) => ({ ...p, [k]: v }))} />
    </View>
  );
  const live = L && ['active', 'pending'].includes(L.status);

  return (
    <Screen>
      <Stack.Screen options={{ title: L ? 'Your listing' : 'Sell this car' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      {L ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <H2>{L.price_text}</H2>
            <Badge text={L.status_label} kind={L.status === 'active' ? 'ok' : L.status === 'rejected' ? 'danger' : 'dark'} />
          </View>
          <P muted>{L.views} views · {L.enquiries} enquir{L.enquiries === 1 ? 'y' : 'ies'}</P>
          {L.reject_reason ? <Notice kind="warn" text={`Needs changes: ${L.reject_reason}`} /> : null}
          {L.enquiries ? <Button title={`Enquiries${L.unread ? ` (${L.unread} new)` : ''}`} kind="outline" onPress={() => router.push({ pathname: '/(tabs)/messages', params: { f: 'sales' } })} /> : null}
          {L.status === 'active' ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button style={{ flex: 1 }} title="Mark as sold" kind="dark" busy={busy === 'sold'} onPress={() => status('sold')} />
              <Button style={{ flex: 1 }} title="Renew" kind="outline" busy={busy === 'renew'} onPress={() => status('renew')} />
            </View>
          ) : null}
          {live ? <Button title="Take it down" kind="plain" busy={busy === 'withdraw'} onPress={() => status('withdraw')} /> : null}
        </Card>
      ) : (
        <P muted style={{ marginBottom: space.md }}>
          Your accepted logbook entries can show on the listing, so buyers see the car's real service history.
          {info?.approval ? ' Our team checks each listing before it goes live.' : ''}
        </P>
      )}

      <Label>Photos (up to 12)</Label>
      <ScrollView horizontal style={{ marginBottom: space.sm }}>
        {photos.map((p, i) => (
          <View key={`${p.url}-${i}`} style={{ marginRight: 8 }}>
            <Image source={{ uri: p.url }} style={{ width: 96, height: 72, borderRadius: radius.sm }} />
            <Text onPress={() => setPhotos((x) => x.filter((_, j) => j !== i))} style={{ color: colors.danger, fontSize: 12, textAlign: 'center', marginTop: 2 }}>
              Remove
            </Text>
          </View>
        ))}
      </ScrollView>
      <Button title="Add photos" kind="outline" icon="images-outline" onPress={addPhotos} />

      <Field label="Asking price ($)" value={f.price} onChangeText={set('price')} keyboardType="number-pad" />
      <Choice options={toOptions(opts.price_type ?? { fixed: 'Fixed price', negotiable: 'Negotiable', offers: 'Offers over' })} value={f.price_type} onChange={set('price_type')} />
      <Field label="Kilometres" value={f.odometer} onChangeText={set('odometer')} keyboardType="number-pad" />
      <Field label="Variant (optional)" value={f.variant} onChangeText={set('variant')} placeholder="e.g. SR5" />
      {opts.body ? (
        <>
          <Label>Body</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}><Choice options={toOptions(opts.body)} value={f.body} onChange={set('body')} /></ScrollView>
        </>
      ) : null}
      {opts.transmission ? (
        <>
          <Label>Transmission</Label>
          <Choice options={toOptions(opts.transmission)} value={f.transmission} onChange={set('transmission')} />
        </>
      ) : null}
      {opts.fuel ? (
        <>
          <Label>Fuel</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}><Choice options={toOptions(opts.fuel)} value={f.fuel} onChange={set('fuel')} /></ScrollView>
        </>
      ) : null}
      <Field label="Rego expires (optional)" value={f.rego_expiry} onChangeText={set('rego_expiry')} placeholder="MM-YYYY" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 2 }}><Field label="Suburb" value={f.suburb} onChangeText={set('suburb')} /></View>
        <View style={{ flex: 1 }}><Field label="Postcode" value={f.postcode} onChangeText={set('postcode')} keyboardType="number-pad" maxLength={4} /></View>
      </View>
      <Field label="Description" value={f.description} onChangeText={set('description')} multiline hint="A couple of sentences at least." />
      {toggle('safety_cert', 'Comes with a safety certificate (RWC)')}
      {toggle('share_logbook', 'Show my Reggie Alerts service history')}
      {flags.share_logbook ? toggle('share_costs', 'Include what I spent') : null}
      {toggle('show_plate', 'Show the number plate')}
      {toggle('show_phone', 'Show my phone number')}
      {flags.show_phone ? <Field label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" /> : null}
      <View style={{ height: space.md }} />
      {L && L.status === 'active' ? (
        <Button title="Save changes" busy={busy === 'save'} onPress={() => save('save')} />
      ) : (
        <>
          <Button title={info?.approval ? 'Send for approval' : 'List it for sale'} busy={busy === 'submit'} onPress={() => save('submit')} />
          <Button title="Save as draft" kind="outline" busy={busy === 'save'} onPress={() => save('save')} />
        </>
      )}
    </Screen>
  );
}
