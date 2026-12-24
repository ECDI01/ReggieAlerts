import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text } from 'react-native';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Btn, Field, FormError, Note, Screen, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useSession } from '../../lib/session';
import { C, F } from '../../lib/theme';

const TYPES = [
  { value: 'club', label: 'Car club' },
  { value: '4wd', label: '4WD club' },
  { value: 'show', label: 'Show organiser' },
  { value: 'motorsport', label: 'Motorsport club' },
  { value: 'bike', label: 'Motorcycle club' },
  { value: 'dirt', label: 'Dirt bike club' },
  { value: 'other', label: 'Automotive group' },
];

export default function NewGroup() {
  const { user, config } = useSession();
  const [name, setName] = useState('');
  const [type, setType] = useState('club');
  const [town, setTown] = useState('');
  const [state, setState] = useState('');
  const [about, setAbout] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!user)
    return (
      <Screen back title="Start a group">
        <SignInPrompt icon="users" title="Start a group" body="Sign in to start a car, bike or 4WD club on Reggie Alerts. It's free." next="/group/new" />
      </Screen>
    );

  const create = async () => {
    setErr('');
    if (!name.trim()) return setErr("Please enter your group's name.");
    if (!state) return setErr('Please choose your state.');
    setBusy(true);
    try {
      const r = await api.post<{ id: number; slug: string; note?: string }>('groups/create', { name, type, town, state, about, plan: 'free' });
      router.replace({ pathname: '/gm/[gid]', params: { gid: String(r.id) } });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Start a group" footer={<Btn icon="check" label="Create group" busy={busy} onPress={create} />}>
      <Text style={{ fontSize: F.body, color: C.text }}>Run your club on Reggie Alerts: a members' feed, events, a blog and more. Free to start.</Text>
      <Field label="Group name" value={name} onChangeText={setName} maxLength={120} placeholder="e.g. Cairns Cruisers Car Club" />
      <Select label="What kind of group?" value={type} options={TYPES} onChange={setType} />
      <Field label="Town or city" optional value={town} onChangeText={setTown} maxLength={80} />
      <Select label="State" value={state} options={[{ value: '', label: 'Choose one' }, ...(config?.states ?? ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT']).map((s) => ({ value: s, label: s }))]} onChange={setState} />
      <Field label="About the group" optional value={about} onChangeText={setAbout} multiline maxLength={1500} style={{ minHeight: 110, textAlignVertical: 'top' }} placeholder="What you're into, where you meet, who can join." />
      <FormError message={err} />
      <Note>Your group starts on the Free plan: unlimited free events, a members' feed and a blog. Ticketed events, paid memberships and sponsors come with Events Plus, which you can add from the group dashboard.</Note>
    </Screen>
  );
}
