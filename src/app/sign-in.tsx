import { router } from 'expo-router';
import React, { useState } from 'react';
import { Button, Field, H1, Notice, P, Screen } from '../components/ui';
import { errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { turnOnPush } from '../lib/push';
import { space } from '../lib/theme';

export default function SignIn() {
  const { signIn } = useAuth();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(login.trim(), password);
      turnOnPush().catch(() => {});
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <H1>Welcome back</H1>
      <P muted style={{ marginBottom: space.lg }}>Use the same email and password as the Reggie Alerts website.</P>
      <Field label="Email" value={login} onChangeText={setLogin} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" onSubmitEditing={submit} />
      {error ? <Notice text={error} /> : null}
      <Button title="Sign in" onPress={submit} busy={busy} disabled={!login || !password} />
      <Button title="Forgot your password?" kind="plain" onPress={() => router.replace('/forgot')} />
      <Button title="New here? Create a free account" kind="outline" onPress={() => router.replace('/register')} />
    </Screen>
  );
}
