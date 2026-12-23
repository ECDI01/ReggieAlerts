import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Btn, Card, ErrorBox, Field, FormError, Icon, Loading, Note, Screen, Section, Select, Tag, Toggle } from '../../../components/ui';
import { api, errorText, Upload } from '../../../lib/api';
import { pickPhotos } from '../../../lib/files';
import { when } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Listing = {
  id: number;
  status: string;
  status_label: string;
  price: number | null;
  price_type: string;
  price_text: string;
  variant: string;
  odometer: number | null;
  body: string;
  transmission: string;
  fuel: string;
  drive: string;
  seats: number | null;
  rego_expiry: string;
  safety_cert: boolean;
  description: string;
  suburb: string;
  postcode: string;
  show_plate: boolean;
  share_logbook: boolean;
  share_costs: boolean;
  photos: { id: number; url: string }[];
  reject_reason: string;
  views: number;
  enquiries: number;
  unread: number;
  expires: string | null;
};
type Res = {
  listing: Listing | null;
  options: { body: string[]; transmission: string[]; fuel: string[]; drive: string[]; price_type: Record<string, string> };
  approval: boolean;
  days: number;
  odometer: number;
  stolen: boolean;
};

function months() {
  const out: { value: string; label: string }[] = [];
  const d = new Date();
  for (let i = 0; i < 13; i++) {
    const x = new Date(d.getFullYear(), d.getMonth() + i, 1);
    const v = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
    out.push({ value: v, label: x.toLocaleString('en-AU', { month: 'long', year: 'numeric' }) });
  }
  return out;
}

export default function Sell() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useSession();
  const v = me?.vehicles.find((x) => String(x.id) === id);
  const { data, error, loading, reload } = useLoad(() => api.get<Res>(`vehicles/${id}/sale`), [id]);
  const [f, setF] = useState<any>(null);
  const [keep, setKeep] = useState<{ id: number; url: string }[]>([]);
  const [added, setAdded] = useState<Upload[]>([]);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!data) return;
    const l = data.listing;
    setF({
      price: l?.price ? String(l.price) : '',
      price_type: l?.price_type || 'negotiable',
      variant: l?.variant || '',
      odometer: l?.odometer ? String(l.odometer) : data.odometer ? String(data.odometer) : '',
      body: l?.body || '',
      transmission: l?.transmission || '',
      fuel: l?.fuel || '',
      drive: l?.drive || '',
      seats: l?.seats ? String(l.seats) : '',
      rego_expiry: l?.rego_expiry || '',
      safety_cert: !!l?.safety_cert,
      description: l?.description || '',
      suburb: l?.suburb || '',
      postcode: l?.postcode || '',
      show_plate: !!l?.show_plate,
      share_logbook: l ? !!l.share_logbook : true,
      share_costs: !!l?.share_costs,
    });
    setKeep(l?.photos ?? []);
    setAdded([]);
    setEditing(!l || ['draft', 'rejected', 'expired', 'withdrawn', 'sold'].includes(l.status));
  }, [data]);

  if (loading && !data)
    return (
      <Screen title="Sell" back>
        <Loading />
      </Screen>
    );
  if (error || !data || !f)
    return (
      <Screen title="Sell" back>
        <ErrorBox message={error || 'Could not load.'} onRetry={reload} />
      </Screen>
    );

  const set = (k: string) => (val: any) => setF((x: any) => ({ ...x, [k]: val }));
  const l = data.listing;
  const live = l && ['active', 'pending'].includes(l.status);

  const save = async (action: 'draft' | 'submit') => {
    setErr('');
    setBusy(action);
    try {
      const r = await api.form<{ message?: string }>(`vehicles/${id}/sale`, { ...f, keep: keep.map((p) => p.id).join(','), action }, added.map((a) => ['photos[]', a] as [string, Upload]));
      Alert.alert(action === 'submit' ? 'Listing sent' : 'Saved', r?.message || (action === 'submit' ? (data.approval ? 'We\'ll check it and let you know when it\'s live.' : 'Your car is now for sale.') : 'Your draft is saved.'));
      reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };

  const status = async (action: 'sold' | 'withdraw' | 'renew') => {
    if (!l) return;
    setBusy(action);
    try {
      const r = await api.post<{ message: string }>(`sales/${l.id}/status`, { action });
      Alert.alert('Done', r.message);
      reload();
    } catch (e) {
      Alert.alert('Could not change it', errorText(e));
    } finally {
      setBusy('');
    }
  };

  if (data.stolen)
    return (
      <Screen title="Sell" back>
        <Note kind="warn" title="This car is listed as stolen">It can't be listed for sale until the stolen report is closed.</Note>
      </Screen>
    );

  const photos = keep.length + added.length;

  return (
    <Screen
      title={`Sell${v ? ' · ' + v.rego : ''}`}
      back
      footer={
        editing ? (
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Btn label={live ? 'Save changes' : data.approval ? 'Send for approval' : 'List for sale'} busy={busy === 'submit'} disabled={!!busy} onPress={() => save('submit')} style={{ flex: 1 }} />
            {!live ? <Btn kind="line" label="Save draft" busy={busy === 'draft'} disabled={!!busy} onPress={() => save('draft')} /> : null}
          </View>
        ) : undefined
      }
    >
      {l ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Tag label={l.status_label.toUpperCase()} kind={l.status === 'active' ? 'red' : l.status === 'rejected' ? 'red' : 'black'} />
            <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{l.price_text}</Text>
          </View>
          {l.status === 'rejected' && l.reject_reason ? <Note kind="warn" title="Not approved">{l.reject_reason}</Note> : null}
          {live ? (
            <>
              <Text style={{ fontSize: F.small, color: C.sub }}>
                {l.views} views · {l.enquiries} enquir{l.enquiries === 1 ? 'y' : 'ies'}
                {l.unread ? ` · ${l.unread} unread` : ''}
                {l.expires ? ` · ends ${when(l.expires).split(',')[0]}` : ''}
              </Text>
              <View style={{ flexDirection: 'row', gap: S.sm, flexWrap: 'wrap' }}>
                <Btn small label="Mark as sold" busy={busy === 'sold'} onPress={() => Alert.alert('Mark as sold?', 'It shows as sold for a week, then disappears.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sold', onPress: () => status('sold') }])} />
                {l.status === 'active' ? <Btn small kind="line" label="Renew" busy={busy === 'renew'} onPress={() => status('renew')} /> : null}
                <Btn small kind="line" label="Take down" busy={busy === 'withdraw'} onPress={() => Alert.alert('Take the listing down?', 'You can list it again later.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Take down', style: 'destructive', onPress: () => status('withdraw') }])} />
                {!editing ? <Btn small kind="ghost" label="Edit details" onPress={() => setEditing(true)} /> : null}
              </View>
              {l.enquiries ? <Btn small kind="line" icon="message-square" label="Buyer chats" onPress={() => router.push('/messages')} style={{ alignSelf: 'flex-start' }} /> : null}
            </>
          ) : null}
        </Card>
      ) : (
        <Note title="Sell privately on Reggie Alerts">{`Free to list. Buyers chat with you in the app, so you never share your phone number. Listings run for ${data.days} days.${data.approval ? ' Our team checks each one first.' : ''}`}</Note>
      )}

      {editing ? (
        <>
          <Section title={`Photos (${photos} of 12)`}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {keep.map((p) => (
                <Thumb key={p.id} uri={p.url} onRemove={() => setKeep(keep.filter((x) => x.id !== p.id))} />
              ))}
              {added.map((a, i) => (
                <Thumb key={a.uri} uri={a.uri} onRemove={() => setAdded(added.filter((_, j) => j !== i))} />
              ))}
              {photos < 12 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add photos"
                  onPress={async () => setAdded([...added, ...(await pickPhotos(12 - photos))])}
                  style={({ pressed }) => [{ width: 110, height: 82, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.field, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white }, pressed && { backgroundColor: C.hover }]}
                >
                  <Icon name="plus" />
                  <Text style={{ fontSize: 12, fontWeight: '800' }}>Add photos</Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </Section>

          <Section title="Price">
            <View style={{ gap: S.md }}>
              <Field label="Price" value={f.price} onChangeText={(t: string) => set('price')(t.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="$" />
              <Select label="Price type" value={f.price_type} options={Object.entries(data.options.price_type).map(([value, label]) => ({ value, label }))} onChange={set('price_type')} />
            </View>
          </Section>

          <Section title="Details">
            <View style={{ gap: S.md }}>
              <Field label="Variant" value={f.variant} onChangeText={set('variant')} placeholder="e.g. SR5, GXL" optional />
              <Field label="Odometer" value={f.odometer} onChangeText={(t: string) => set('odometer')(t.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="km" />
              <Select label="Body" value={f.body} options={data.options.body} onChange={set('body')} optional />
              <Select label="Transmission" value={f.transmission} options={data.options.transmission} onChange={set('transmission')} optional />
              <Select label="Fuel" value={f.fuel} options={data.options.fuel} onChange={set('fuel')} optional />
              <Select label="Drive" value={f.drive} options={data.options.drive} onChange={set('drive')} optional />
              <Field label="Seats" value={f.seats} onChangeText={(t: string) => set('seats')(t.replace(/\D/g, ''))} keyboardType="number-pad" optional />
              <Select label="Rego paid until" value={f.rego_expiry} options={months()} onChange={set('rego_expiry')} optional />
              <Toggle label="Has a safety certificate (RWC)" value={f.safety_cert} onChange={set('safety_cert')} />
              <Field label="Description" value={f.description} onChangeText={set('description')} multiline maxLength={3000} placeholder="Condition, service history, extras, why you're selling…" hint="At least a couple of sentences." />
            </View>
          </Section>

          <Section title="Where the car is">
            <View style={{ flexDirection: 'row', gap: S.md }}>
              <View style={{ flex: 2 }}>
                <Field label="Suburb" value={f.suburb} onChangeText={set('suburb')} autoCapitalize="words" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Postcode" value={f.postcode} onChangeText={(t: string) => set('postcode')(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" />
              </View>
            </View>
          </Section>

          <Section title="What buyers can see">
            <View style={{ gap: S.sm }}>
              <Toggle label="Show the number plate" value={f.show_plate} onChange={set('show_plate')} />
              <Toggle label="Share the logbook" hint="Buyers see your service history and can download a checked PDF." value={f.share_logbook} onChange={set('share_logbook')} />
              <Toggle label="Include costs in the logbook" value={f.share_costs} onChange={set('share_costs')} />
            </View>
          </Section>
          <FormError message={err} />
        </>
      ) : null}
    </Screen>
  );
}

function Thumb({ uri, onRemove }: { uri: string; onRemove: () => void }) {
  return (
    <View style={{ width: 110, height: 82, backgroundColor: C.hover }}>
      <Image source={{ uri }} style={{ width: 110, height: 82 }} />
      <Pressable accessibilityLabel="Remove photo" onPress={onRemove} hitSlop={8} style={{ position: 'absolute', top: 4, right: 4, backgroundColor: C.black, padding: 3 }}>
        <Icon name="x" size={14} color={C.white} />
      </Pressable>
    </View>
  );
}
