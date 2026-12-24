import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Btn, DateField, Field, FormError, Note, Screen, Select } from '../../components/ui';
import { api, apiHeaders, apiUrl, errorText } from '../../lib/api';
import { localIso, QUARTER_TIMES, splitIso, today } from '../../lib/owner';

/** Add time you forgot to clock, or correct a session. Both need a reason, which is kept with the record. */
export default function SessionForm() {
  const p = useLocalSearchParams<{ id?: string; start?: string; end?: string; note?: string }>();
  const s = p.start ? splitIso(p.start) : { date: today(), time: '09:00' };
  const e = p.end ? splitIso(p.end) : { date: s.date, time: '10:00' };
  const snap = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    const q = Math.round(m / 15) * 15;
    return q === 60 ? `${String(Math.min(23, h + 1)).padStart(2, '0')}:00` : `${String(h).padStart(2, '0')}:${String(q).padStart(2, '0')}`;
  };
  const [date, setDate] = useState(s.date);
  const [start, setStart] = useState(snap(s.time));
  const [endDate, setEndDate] = useState(e.date);
  const [end, setEnd] = useState(snap(e.time));
  const [note, setNote] = useState(p.note ?? '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    setErr('');
    setBusy(true);
    try {
      const r = await api.post<{ message: string }>('biz/time', { id: p.id ? Number(p.id) : 0, start: localIso(date, start), end: localIso(endDate, end), note, reason });
      Alert.alert('Saved', r.message);
      router.back();
    } catch (x) {
      setErr(errorText(x));
    } finally {
      setBusy(false);
    }
  };
  const del = () =>
    Alert.alert('Remove this session?', 'It is taken out of your hours, but kept in the history for your records.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          if (reason.trim().length < 5) return setErr('Please give a reason first (at least 5 letters).');
          try {
            await fetchDelete(String(p.id), reason);
            router.back();
          } catch (x) {
            setErr(errorText(x));
          }
        },
      },
    ]);

  return (
    <Screen back title={p.id ? 'Correct session' : 'Add missed time'} footer={<Btn icon="check" label="Save" busy={busy} onPress={save} />}>
      <Note>{p.id ? 'Changes are kept in the session history, with your reason.' : 'Time added later is marked as entered manually, with your reason.'}</Note>
      <DateField label="Started on" value={date} onChange={(v) => { setDate(v); if (endDate < v) setEndDate(v); }} />
      <Select label="Start time" value={start} options={QUARTER_TIMES} onChange={setStart} />
      <DateField label="Finished on" value={endDate} onChange={setEndDate} />
      <Select label="Finish time" value={end} options={QUARTER_TIMES} onChange={setEnd} />
      <Field label="What you worked on" optional value={note} onChangeText={setNote} maxLength={255} />
      <Field label="Reason" value={reason} onChangeText={setReason} maxLength={255} placeholder={p.id ? 'e.g. Forgot to clock out' : 'e.g. Phone was flat'} hint="Required. Kept with the record." />
      <FormError message={err} />
      {p.id ? <Btn kind="ghost" icon="trash-2" label="Remove session" onPress={del} /> : null}
    </Screen>
  );
}

async function fetchDelete(id: string, reason: string) {
  const res = await fetch(apiUrl(`biz/time/${id}`, { reason }), { method: 'DELETE', headers: apiHeaders(false), credentials: 'omit' });
  if (!res.ok) {
    let msg = 'Could not remove it. Please try again.';
    try {
      msg = (await res.json()).message || msg;
    } catch {}
    throw new Error(msg);
  }
}
