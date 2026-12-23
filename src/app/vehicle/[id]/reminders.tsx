import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, Chips, DateField, Empty, ErrorBox, Field, FormError, Loading, Screen, Select } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { day, daysUntil, km } from '../../../lib/format';
import { C, F, S } from '../../../lib/theme';
import type { Reminder } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

const QUICK = ['Rego renewal', 'Service', 'Insurance', 'Tyres', 'Safety certificate', 'Licence renewal'];
const REPEAT = [
  { value: '0', label: "Don't repeat" },
  { value: '3', label: 'Every 3 months' },
  { value: '6', label: 'Every 6 months' },
  { value: '12', label: 'Every year' },
  { value: '24', label: 'Every 2 years' },
];

export default function Reminders() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload, refreshing, pull } = useLoad(() => api.get<{ reminders: Reminder[] }>(`vehicles/${id}/reminders`), [id]);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(0);
  const rows = data?.reminders ?? [];

  const act = async (r: Reminder, action: 'done' | 'delete') => {
    setBusyId(r.id);
    try {
      await api.post(`reminders/${r.id}`, { action });
      reload();
    } catch (e) {
      Alert.alert('Could not save', errorText(e));
    } finally {
      setBusyId(0);
    }
  };

  return (
    <Screen title="Reminders" back refreshing={refreshing} onRefresh={pull} footer={!adding ? <Btn label="Add a reminder" icon="plus" onPress={() => setAdding(true)} /> : undefined}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {adding ? (
        <AddReminder
          id={id}
          onDone={() => {
            setAdding(false);
            reload();
          }}
          onCancel={() => setAdding(false)}
        />
      ) : null}
      {data && !rows.length && !adding ? <Empty icon="bell" title="No reminders" body="We'll send a notification and an email before rego, services and insurance are due." /> : null}
      {rows.map((r) => {
        const d = daysUntil(r.due_date);
        const late = d !== null && d < 0;
        return (
          <Card key={r.id} style={late ? { borderColor: C.red } : undefined}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S.sm }}>
              <Text style={{ flex: 1, fontSize: F.large, fontWeight: '900', color: C.text }}>{r.title}</Text>
              {d !== null ? <Text style={{ fontSize: F.small, fontWeight: '900', color: d <= 30 ? C.red : C.sub }}>{late ? `${-d} days overdue` : d === 0 ? 'Today' : `In ${d} days`}</Text> : null}
            </View>
            <Text style={{ fontSize: F.small, color: C.sub }}>
              {[r.due_date ? 'Due ' + day(r.due_date) : '', r.due_odometer ? 'at ' + km(r.due_odometer) : ''].filter(Boolean).join(' or ')}
              {r.repeat_months ? ` · repeats every ${r.repeat_months === 12 ? 'year' : r.repeat_months + ' months'}` : ''}
            </Text>
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Btn small icon="check" label={r.repeat_months && r.due_date ? 'Done, set next' : 'Mark done'} busy={busyId === r.id} onPress={() => act(r, 'done')} style={{ flex: 1 }} />
              <Btn
                small
                kind="line"
                label="Delete"
                disabled={busyId === r.id}
                onPress={() => Alert.alert('Delete this reminder?', r.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => act(r, 'delete') }])}
              />
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

function AddReminder({ id, onDone, onCancel }: { id: string; onDone: () => void; onCancel: () => void }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [odo, setOdo] = useState('');
  const [repeat, setRepeat] = useState('0');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    if (!title.trim()) return setErr('Give the reminder a name.');
    if (!date && !odo) return setErr('Set a due date or an odometer reading.');
    setBusy(true);
    setErr('');
    try {
      await api.post(`vehicles/${id}/reminders`, { title: title.trim(), due_date: date, due_odometer: odo.replace(/\D/g, ''), repeat_months: parseInt(repeat, 10) });
      onDone();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>New reminder</Text>
      <Chips
        options={QUICK}
        value={QUICK.includes(title) ? [title] : []}
        onChange={(v) => {
          const t = v[0] ?? '';
          setTitle(t);
          if (t === 'Rego renewal' || t === 'Insurance') setRepeat('12');
        }}
      />
      <Field label="Name" value={title} onChangeText={setTitle} placeholder="e.g. Rego renewal" maxLength={100} />
      <DateField label="Due date" value={date} onChange={setDate} optional />
      <Field label="Or due at odometer" value={odo} onChangeText={setOdo} keyboardType="number-pad" placeholder="km" optional />
      <Select label="Repeat" value={repeat} options={REPEAT} onChange={setRepeat} />
      <FormError message={err} />
      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <Btn label="Save" busy={busy} onPress={save} style={{ flex: 1 }} />
        <Btn kind="line" label="Cancel" onPress={onCancel} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}
