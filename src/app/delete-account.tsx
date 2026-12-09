import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { Button, Card, Field, H2, Notice, P, Screen } from '../components/ui';
import { api, errorText, saveToken } from '../lib/api';
import { useAuth } from '../lib/auth';
import { space } from '../lib/theme';

/** Required by Google Play and the App Store: people can delete their account in the app. */
export default function DeleteAccount() {
  const { signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const deleteNow = async () => {
    setBusy('now');
    setMsg(null);
    try {
      await api.post('app/delete-account', { password });
      await saveToken(null);
      await signOut();
      router.dismissAll();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const byEmail = async () => {
    setBusy('email');
    setMsg(null);
    try {
      await api.post('privacy/delete-request');
      setMsg({ kind: 'ok', text: 'We’ve emailed you a link. Your account is deleted once you confirm it.' });
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Delete account' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <H2>This deletes everything</H2>
        <P muted style={{ marginBottom: space.md }}>
          Your cars, logbooks, reminders, messages, sale listings and business listings are removed for good. This can't be
          undone.
        </P>
        <Field label="Type your password to confirm" value={password} onChangeText={setPassword} secureTextEntry />
        <Button title="Delete my account" kind="danger" onPress={deleteNow} busy={busy === 'now'} disabled={!password} />
      </Card>
      <Button title="Email me a confirmation link instead" kind="plain" onPress={byEmail} busy={busy === 'email'} />
    </Screen>
  );
}
