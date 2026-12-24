import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { Btn, DateField, Field, FormError, Icon, Loading, Note, Screen, Section, Select, Toggle } from '../../../components/ui';
import { api, errorText, type Upload } from '../../../lib/api';
import { pickPhotos } from '../../../lib/files';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import type { EventFull } from '../../../lib/types';

const TYPES = [
  { value: 'meet', label: 'Car meet' },
  { value: 'bikes', label: 'Bike meet' },
  { value: 'run', label: 'Club run' },
  { value: 'ride', label: 'Motorbike ride' },
  { value: 'dirt', label: 'Dirt bike ride' },
  { value: 'show', label: 'Show' },
  { value: 'track', label: 'Track day' },
  { value: '4wd', label: '4WD trip' },
  { value: 'swap', label: 'Swap meet' },
  { value: 'other', label: 'Other' },
];
const pad = (n: number) => String(n).padStart(2, '0');
const TIMES = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 ? '30' : '00';
  return { value: `${pad(h)}:${m}`, label: `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}` };
});
type Ticket = { id?: number; name: string; price: string; qty: string; note: string };

export default function GmEvent() {
  const { gid, id } = useLocalSearchParams<{ gid: string; id?: string }>();
  const { config } = useSession();
  const [ready, setReady] = useState(!id);
  const [f, setF] = useState({ title: '', etype: 'meet', date: '', start: '09:00', end: '', end_date: '', place: '', address: '', town: '', state: 'QLD', about: '', bring: '', rules: '', schedule: '', tags: '' });
  const [entry, setEntry] = useState<'free' | 'ticketed'>('free');
  const [family, setFamily] = useState(false);
  const [dogs, setDogs] = useState(false);
  const [hideAddr, setHideAddr] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([{ name: 'General entry', price: '', qty: '', note: '' }]);
  const [image, setImage] = useState<Upload | null>(null);
  const [oldImage, setOldImage] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!id) return;
    api
      .get<EventFull & { start_local?: string; end_local?: string; etype?: string; family?: boolean; dogs?: boolean; hide_address?: boolean }>(`groups/event/${id}`)
      .then((e) => {
        const [d, t] = String(e.start_local || '').split(' ');
        const [ed, et] = String(e.end_local || '').split(' ');
        setF({
          title: e.title,
          etype: e.etype || (TYPES.find((x) => x.label === e.type)?.value ?? 'other'),
          date: d || '',
          start: (t || '09:00').slice(0, 5),
          end: et ? et.slice(0, 5) : '',
          end_date: ed && ed !== d ? ed : '',
          place: e.place || '',
          address: e.address || '',
          town: e.town || '',
          state: e.state || 'QLD',
          about: e.about || '',
          bring: (e.bring || []).join('\n'),
          rules: (e.rules || []).join('\n'),
          schedule: (e.schedule || []).map((s) => [s.time, s.title, s.detail].filter(Boolean).join(' | ')).join('\n'),
          tags: (e.tags || []).filter((t2) => t2 !== 'Family friendly' && t2 !== 'Dog friendly').join(', '),
        });
        setEntry(e.entry === 'ticketed' ? 'ticketed' : 'free');
        setFamily(!!e.family);
        setDogs(!!e.dogs);
        setHideAddr(!!(e.hide_address ?? e.address_hidden));
        if (e.tickets?.length) setTickets(e.tickets.map((t2) => ({ id: t2.id, name: t2.name, price: String(t2.cents / 100), qty: '', note: t2.note || '' })));
        setOldImage(e.image_full || e.image || '');
        setReady(true);
      })
      .catch((x) => {
        setErr(errorText(x));
        setReady(true);
      });
  }, [id]);

  const save = async (status: 'live' | 'draft') => {
    setErr('');
    if (!f.title.trim()) return setErr('Please give your event a name.');
    if (!f.date) return setErr('Please choose the date.');
    setBusy(status);
    try {
      const body: Record<string, string | number> = { ...f, id: id ? Number(id) : 0, entry, status, family_friendly: family ? 1 : 0, dog_friendly: dogs ? 1 : 0, hide_address: hideAddr ? 1 : 0 };
      if (entry === 'ticketed') body.tickets = JSON.stringify(tickets.filter((t) => t.name.trim()).map((t) => ({ id: t.id, name: t.name, price: t.price, qty: Number(t.qty) || 0, note: t.note })));
      const r = await api.form<{ message: string }>(`groups/manage/${gid}/event`, body, image ? [['image', image]] : []);
      Alert.alert('Saved', r.message, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };
  const photo = async () => {
    const files = await pickPhotos(1);
    if (files.length) setImage(files[0]);
  };
  const tset = (i: number, k: keyof Ticket, v: string) => setTickets(tickets.map((t, j) => (j === i ? { ...t, [k]: v } : t)));

  if (!ready) return <Screen back title="Event"><Loading /></Screen>;
  return (
    <Screen
      back
      title={id ? 'Edit event' : 'New event'}
      footer={
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Btn label={id ? 'Save' : 'Post event'} icon="check" busy={busy === 'live'} onPress={() => save('live')} style={{ flex: 2 }} />
          <Btn label="Save draft" kind="line" busy={busy === 'draft'} onPress={() => save('draft')} style={{ flex: 1 }} />
        </View>
      }>
      <Field label="Event name" value={f.title} onChangeText={set('title')} maxLength={120} />
      <Select label="Type" value={f.etype} options={TYPES} onChange={set('etype')} />
      <Section title="When">
        <DateField label="Date" value={f.date} onChange={set('date')} />
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={{ flex: 1 }}>
            <Select label="Starts" value={f.start} options={TIMES} onChange={set('start')} />
          </View>
          <View style={{ flex: 1 }}>
            <Select label="Finishes" value={f.end} options={[{ value: '', label: 'Not set' }, ...TIMES]} onChange={set('end')} />
          </View>
        </View>
        {f.end ? <DateField label="Finish date (if it runs over more than one day)" value={f.end_date} onChange={set('end_date')} /> : null}
      </Section>
      <Section title="Where">
        <Field label="Place name" value={f.place} onChangeText={set('place')} placeholder="e.g. Brisbane Showgrounds" />
        <Field label="Street address" optional value={f.address} onChangeText={set('address')} />
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={{ flex: 2 }}>
            <Field label="Town or suburb" value={f.town} onChangeText={set('town')} />
          </View>
          <View style={{ flex: 1 }}>
            <Select label="State" value={f.state} options={config?.states ?? ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT']} onChange={set('state')} />
          </View>
        </View>
        <Toggle label="Only show the address to people going" value={hideAddr} onChange={setHideAddr} />
      </Section>
      <Section title="Details">
        <Field label="About the event" value={f.about} onChangeText={set('about')} multiline maxLength={3000} style={{ minHeight: 120, textAlignVertical: 'top' }} />
        <Field label="Schedule" optional value={f.schedule} onChangeText={set('schedule')} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} hint="One per line: time | what's on | details" placeholder={'8:00am | Gates open\n10:00am | Judging | Show & shine'} />
        <Field label="What to bring" optional value={f.bring} onChangeText={set('bring')} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} hint="One per line" />
        <Field label="Rules" optional value={f.rules} onChangeText={set('rules')} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} hint="One per line" />
        <Field label="Tags" optional value={f.tags} onChangeText={set('tags')} placeholder="e.g. Food trucks, Judging" hint="Up to 4, separated by commas" />
        <Toggle label="Family friendly" value={family} onChange={setFamily} />
        <Toggle label="Dog friendly" value={dogs} onChange={setDogs} />
      </Section>
      <Section title="Picture">
        {image || oldImage ? <Image source={{ uri: image ? image.uri : oldImage }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} /> : null}
        <Btn kind="line" icon="image" label={image || oldImage ? 'Change picture' : 'Add a picture'} onPress={photo} />
      </Section>
      <Section title="Entry">
        <Select
          label="Entry"
          value={entry}
          options={[
            { value: 'free', label: 'Free event' },
            { value: 'ticketed', label: 'Sell tickets (Events Plus)' },
          ]}
          onChange={(v) => setEntry(v as 'free' | 'ticketed')}
        />
        {entry === 'ticketed' ? (
          <>
            {tickets.map((t, i) => (
              <View key={i} style={{ gap: S.sm, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '900', color: C.text }}>Ticket {i + 1}</Text>
                  {tickets.length > 1 ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Remove ticket ${i + 1}`} onPress={() => setTickets(tickets.filter((_, j) => j !== i))} hitSlop={8}>
                      <Icon name="trash-2" size={18} color={C.sub} />
                    </Pressable>
                  ) : null}
                </View>
                <Field label="Name" value={t.name} onChangeText={(v) => tset(i, 'name', v)} maxLength={80} />
                <View style={{ flexDirection: 'row', gap: S.sm }}>
                  <View style={{ flex: 1 }}>
                    <Field label="Price ($)" value={t.price} onChangeText={(v) => tset(i, 'price', v)} keyboardType="decimal-pad" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="How many" optional value={t.qty} onChangeText={(v) => tset(i, 'qty', v)} keyboardType="number-pad" hint="Empty = no limit" />
                  </View>
                </View>
                <Field label="Note" optional value={t.note} onChangeText={(v) => tset(i, 'note', v)} maxLength={120} placeholder="e.g. Under 12s free" />
              </View>
            ))}
            {tickets.length < 6 ? <Btn kind="line" icon="plus" label="Add another ticket" onPress={() => setTickets([...tickets, { name: '', price: '', qty: '', note: '' }])} /> : null}
          </>
        ) : null}
      </Section>
      <FormError message={err} />
      <Note>Events show straight away. Members who say they're going get it added to their calendar.</Note>
      <View style={{ height: S.md }} />
    </Screen>
  );
}
