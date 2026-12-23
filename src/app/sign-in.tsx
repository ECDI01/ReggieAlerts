import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Btn, Field, FormError, H1, P, Screen } from '../components/ui';
import { errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { S } from '../lib/theme';

export default function SignIn() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { signIn } = useSession();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async () => {
    if (!login.trim() || !password) return setErr('Enter your username or email, and your password.');
    setBusy(true);
    setErr('');
    try {
      await signIn(login.trim(), password);
      if (next) router.replace(next as any);
      else if (router.canGoBack()) router.back();
      else router.replace('/garage');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Sign in" back>
      <View style={{ gap: 6 }}>
        <H1>Welcome back</H1>
        <P sub>Sign in to see your garage and messages about your cars.</P>
      </View>
      <Field label="Username or email" value={login} onChangeText={setLogin} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={go} returnKeyType="go" />
      <FormError message={err} />
      <Btn label="Sign in" busy={busy} onPress={go} />
      <View style={{ gap: S.sm }}>
        <Btn kind="ghost" label="Forgot your password?" onPress={() => router.push('/forgot')} />
        <Btn kind="line" label="New here? Create an account" onPress={() => router.replace('/register')} />
      </View>
    </Screen>
  );
}
