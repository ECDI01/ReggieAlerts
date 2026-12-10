import { router } from 'expo-router';
import React, { useState } from 'react';
import { Button, Field, H1, Notice, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { space } from '../lib/theme';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.post('app/forgot', { email: email.trim() });
      setDone(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <H1>Reset your password</H1>
      {done ? (
        <>
          <Notice kind="ok" text="If that email has a Reggie Alerts account, a reset link is on its way. Check your inbox (and junk folder)." />
          <Button title="Back to sign in" onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <>
          <P muted style={{ marginBottom: space.lg }}>We'll email you a link to choose a new password.</P>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          {error ? <Notice text={error} /> : null}
          <Button title="Send reset link" onPress={submit} busy={busy} disabled={!email} />
        </>
      )}
    </Screen>
  );
}
