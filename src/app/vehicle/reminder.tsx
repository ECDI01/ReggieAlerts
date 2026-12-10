import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Button, Choice, Field, Label, Notice, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { toIsoDate } from '../../lib/helpers';

const QUICK = ['Rego renewal', 'Service', 'Insurance', 'Tyres', 'Safety certificate'];

/** Add a reminder: a due date and/or a due odometer reading, optionally repeating. */
export default function ReminderForm() {
  const { vid } = useLocalSearchParams<{ vid: string }>();
  const [f, setF] = useState({ title: '', due_date: '', due_odometer: '', repeat_months: '0' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.post(`vehicles/${vid}/reminders`, { ...f, due_date: toIsoDate(f.due_date) });
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Add reminder' }} />
      <Label>What for?</Label>
      <Choice options={QUICK.map((q) => ({ value: q, label: q }))} value={f.title} onChange={set('title')} />
      <Field label="Name" value={f.title} onChangeText={set('title')} placeholder="e.g. Rego renewal" />
      <Field label="Due date" value={f.due_date} onChangeText={set('due_date')} placeholder="DD-MM-YYYY" />
      <Field label="Or due at odometer (km)" value={f.due_odometer} onChangeText={set('due_odometer')} keyboardType="number-pad" />
      <Label>Repeat</Label>
      <Choice
        options={[
          { value: '0', label: 'Once' },
          { value: '6', label: 'Every 6 months' },
          { value: '12', label: 'Every year' },
        ]}
        value={f.repeat_months}
        onChange={set('repeat_months')}
      />
      {error ? <Notice text={error} /> : null}
      <Button title="Save reminder" onPress={save} busy={busy} disabled={!f.title || (!f.due_date && !f.due_odometer)} />
    </Screen>
  );
}
