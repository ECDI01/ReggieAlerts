import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Button, Field, Notice, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { space } from '../lib/theme';

export default function Profile() {
  const { user, me, refreshMe } = useAuth();
  const profile = me?.profile ?? me?.user ?? user ?? {};
  const [firstName, setFirstName] = useState(String(profile.first_name ?? ''));
  const [phone, setPhone] = useState(String(profile.phone ?? ''));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post('me', { first_name: firstName, phone });
      await refreshMe();
      setMsg({ kind: 'ok', text: 'Saved.' });
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Profile' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Field label="First name" value={firstName} onChangeText={setFirstName} />
      <Field label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" hint="Never shown to people who message you." />
      <P muted style={{ marginBottom: space.lg }}>Email: {String(profile.email ?? user?.email ?? '')}</P>
      <Button title="Save" onPress={save} busy={busy} />
    </Screen>
  );
}
