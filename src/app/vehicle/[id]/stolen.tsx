import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Linking, Text, View } from 'react-native';
import { Btn, Card, Chips, DateField, ErrorBox, Field, FormError, Loading, Note, Plate, Screen, Section, Select, Toggle } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { today, when } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Report = {
  id: number;
  notes: string;
  police_ref: string;
  police_ack: boolean;
  created: string;
  updated: string | null;
  last_seen: string | null;
  suburb: string;
  city: string;
  place_state: string;
  sightings: { id: number; note: string; photo: string; seen_at: string }[];
};

const TIMES = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 ? '30' : '00';
  const label = `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`;
  return { value: `${String(h).padStart(2, '0')}:${m}`, label };
});

export default function Stolen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, config, refreshMe } = useSession();
  const v = me?.vehicles.find((x) => String(x.id) === id);
  const { data, error, loading, reload } = useLoad(() => api.get<{ report: Report | null }>(`vehicles/${id}/stolen`), [id]);
  const police = config?.stolen;
  const r = data?.report;

  const callPolice = police?.police_tel ? (
    <Btn kind="black" icon="phone" label={`Call ${police.police_label || 'police'}${police.police_phone ? ' ' + police.police_phone : ''}`} onPress={() => Linking.openURL(`tel:${police.police_tel}`)} />
  ) : null;

  return (
    <Screen title={r ? 'Stolen report' : 'Report stolen'} back>
      {v ? <Plate rego={v.rego} state={v.state} /> : null}
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !r ? <NewReport id={id} states={config?.states ?? []} defaultState={v?.state ?? 'QLD'} callPolice={callPolice} active={v?.status === 'active'} onDone={() => { reload(); refreshMe(); }} /> : null}
      {r ? <Active id={id} r={r} states={config?.states ?? []} callPolice={callPolice} onChange={() => { reload(); refreshMe(); }} /> : null}
    </Screen>
  );
}

function NewReport({ id, states, defaultState, callPolice, active, onDone }: { id: string; states: string[]; defaultState: string; callPolice: React.ReactNode; active: boolean; onDone: () => void }) {
  const [ref, setRef] = useState('');
  const [ack, setAck] = useState(false);
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('');
  const [suburb, setSuburb] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState(defaultState);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async () => {
    if (!ref.trim() && !ack) return setErr('Add your police reference, or confirm you will contact police.');
    setBusy(true);
    setErr('');
    try {
      const res = await api.post<{ message: string }>(`vehicles/${id}/stolen`, {
        police_ref: ref.trim(),
        police_ack: ack ? 1 : 0,
        notes: notes.trim(),
        last_seen_at: date ? `${date} ${time || '00:00'}` : '',
        suburb: suburb.trim(),
        city: city.trim(),
        place_state: state,
      });
      Alert.alert('Reported', res.message);
      onDone();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!active)
    return (
      <>
        <Note kind="warn" title="We need to confirm you own this car first">Call the police now, then contact us so we can fast-track your proof of ownership.</Note>
        {callPolice}
      </>
    );

  return (
    <>
      <Note kind="warn" title="Tell the police first">
        <Text style={{ fontSize: F.small, color: C.text, lineHeight: 19 }}>If it's happening now, call 000. Otherwise report it to police and get a reference number.</Text>
      </Note>
      {callPolice}
      <Section title="Police">
        <View style={{ gap: S.md }}>
          <Field label="Police reference number" value={ref} onChangeText={setRef} autoCapitalize="characters" optional />
          {!ref.trim() ? <Toggle label="I will report it to police" hint="You can add the reference number later." value={ack} onChange={setAck} /> : null}
        </View>
      </Section>
      <Section title="Last seen">
        <View style={{ gap: S.md }}>
          <DateField label="Date" value={date} onChange={setDate} />
          <Select label="Time" value={time} options={TIMES} onChange={setTime} optional placeholder="Roughly when?" />
          <Field label="Suburb" value={suburb} onChangeText={setSuburb} autoCapitalize="words" />
          <Field label="Town or city" value={city} onChangeText={setCity} autoCapitalize="words" />
          <Chips label="State" options={states.length ? states : ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT']} value={[state]} onChange={(x) => x[0] && setState(x[0])} />
        </View>
      </Section>
      <Field label="Anything that helps people spot it" value={notes} onChangeText={setNotes} multiline maxLength={800} placeholder="Stickers, damage, roof racks, what was inside…" optional />
      <Note>People who look up your plate are told it's stolen, shown your police reference, and asked to contact police. Your details are never shown.</Note>
      <FormError message={err} />
      <Btn label="Report my car stolen" busy={busy} onPress={send} />
    </>
  );
}

function Active({ id, r, states, callPolice, onChange }: { id: string; r: Report; states: string[]; callPolice: React.ReactNode; onChange: () => void }) {
  const [editing, setEditing] = useState(false);
  const [ref, setRef] = useState(r.police_ref);
  const [notes, setNotes] = useState(r.notes);
  const [suburb, setSuburb] = useState(r.suburb);
  const [city, setCity] = useState(r.city);
  const [state, setState] = useState(r.place_state);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const save = async () => {
    setBusy('save');
    setErr('');
    try {
      const res = await api.post<{ message: string }>(`vehicles/${id}/stolen/update`, { police_ref: ref.trim(), notes: notes.trim(), suburb, city, place_state: state, police_ack: r.police_ack ? 1 : 0 });
      Alert.alert('Saved', res.message);
      setEditing(false);
      onChange();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };

  const close = (outcome: 'recovered' | 'found' | 'cancelled') => async () => {
    setBusy(outcome);
    try {
      const res = await api.post<{ message: string }>(`vehicles/${id}/stolen/close`, { outcome });
      Alert.alert('Report closed', res.message);
      onChange();
      router.back();
    } catch (e) {
      Alert.alert('Could not close it', errorText(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <Card style={{ borderColor: C.red }}>
        <Text style={{ fontSize: F.large, fontWeight: '900', color: C.red }}>Reported stolen</Text>
        <Text style={{ fontSize: F.small, color: C.sub }}>
          Reported {when(r.created)}
          {r.updated ? ` · updated ${when(r.updated)}` : ''}
        </Text>
        {!editing ? (
          <View style={{ gap: 6 }}>
            <Line k="Police ref" v={r.police_ref || (r.police_ack ? 'Not added yet' : '–')} />
            <Line k="Last seen" v={[r.last_seen ? when(r.last_seen) : '', [r.suburb, r.city, r.place_state].filter(Boolean).join(', ')].filter(Boolean).join(' · ') || '–'} />
            {r.notes ? <Line k="Details" v={r.notes} /> : null}
          </View>
        ) : (
          <View style={{ gap: S.md }}>
            <Field label="Police reference number" value={ref} onChangeText={setRef} autoCapitalize="characters" />
            <Field label="Suburb" value={suburb} onChangeText={setSuburb} />
            <Field label="Town or city" value={city} onChangeText={setCity} />
            <Chips label="State" options={states} value={state ? [state] : []} onChange={(x) => setState(x[0] ?? '')} />
            <Field label="Details" value={notes} onChangeText={setNotes} multiline maxLength={800} />
            <FormError message={err} />
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Btn label="Save" busy={busy === 'save'} onPress={save} style={{ flex: 1 }} />
              <Btn kind="line" label="Cancel" onPress={() => setEditing(false)} style={{ flex: 1 }} />
            </View>
          </View>
        )}
        {!editing ? <Btn small kind="line" icon="edit-2" label="Update the report" onPress={() => setEditing(true)} style={{ alignSelf: 'flex-start' }} /> : null}
      </Card>
      {callPolice}

      {r.sightings?.length ? (
        <Section title={`Sightings (${r.sightings.length})`}>
          {r.sightings.map((s) => (
            <Card key={s.id}>
              <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{when(s.seen_at)}</Text>
              {s.note ? <Text style={{ fontSize: F.body, color: C.text }}>{s.note}</Text> : null}
              {s.photo ? <Image source={{ uri: s.photo }} style={{ width: '100%', aspectRatio: 4 / 3 }} /> : null}
            </Card>
          ))}
        </Section>
      ) : null}

      <Section title="Got it back?">
        <View style={{ gap: S.sm }}>
          <Btn label="I got my car back" icon="check" busy={busy === 'recovered'} onPress={close('recovered')} />
          <Btn kind="line" label="It wasn't stolen after all" busy={busy === 'found'} onPress={close('found')} />
          <Btn kind="ghost" label="Cancel the report" busy={busy === 'cancelled'} onPress={() => Alert.alert('Cancel the report?', 'Your car will no longer show as stolen.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Cancel report', style: 'destructive', onPress: close('cancelled') }])} />
          <Text style={{ fontSize: F.small, color: C.sub }}>Let the police know too.</Text>
        </View>
      </Section>
    </>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: S.md }}>
      <Text style={{ width: 80, fontSize: F.small, color: C.sub, fontWeight: '700' }}>{k}</Text>
      <Text style={{ flex: 1, fontSize: F.body, color: C.text }}>{v}</Text>
    </View>
  );
}
