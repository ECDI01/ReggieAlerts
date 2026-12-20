import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { ConfirmEmail } from '../components/ConfirmEmail';
import { Button, Field, Notice, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { space } from '../lib/theme';

/** Account details: just a username. We never ask for a real name or phone number. */
export default function Profile() {
  const { user, me, refreshMe } = useAuth();
  const profile = me?.profile ?? me?.user ?? user ?? {};
  const [username, setUsername] = useState(String(profile.username ?? profile.first_name ?? ''));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post('me', { username: username.trim() });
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
      <ConfirmEmail />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Field
        label="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        hint="The only name other people see. Use a nickname, not your real name."
      />
      <P muted style={{ marginBottom: space.lg }}>Email: {String(profile.email ?? user?.email ?? '')} (never shown to anyone){profile.email_confirmed ? ' · confirmed' : ''}</P>
      <Button title="Save" onPress={save} busy={busy} disabled={!username.trim()} />
    </Screen>
  );
}
