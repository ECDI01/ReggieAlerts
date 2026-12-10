import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { HumanCheck } from '../components/HumanCheck';
import { Button, Field, H1, Notice, P, Screen } from '../components/ui';
import { errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { openPage, pageLink } from '../lib/links';
import { turnOnPush } from '../lib/push';
import { colors, space } from '../lib/theme';

export default function Register() {
  const { register, config } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const submit = async (cf_token?: string) => {
    if (password.length < 10) return setError('Your password needs at least 10 characters.');
    if (!agree) return setError('Please agree to the terms and privacy policy.');
    if (config?.human_check && !cf_token) return setChecking(true);
    setBusy(true);
    setError(null);
    try {
      await register({ first_name: firstName.trim(), email: email.trim(), password, cf_token });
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
      <H1>Join Reggie Alerts — it's free</H1>
      <P muted style={{ marginBottom: space.lg }}>
        Add your cars so people can reach you, keep your logbook and reminders in one place, and get alerts.
      </P>
      <Field label="First name" value={firstName} onChangeText={setFirstName} autoComplete="given-name" />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry hint="At least 10 characters." autoComplete="new-password" />
      <Pressable onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: space.lg }}>
        <Ionicons name={agree ? 'checkbox' : 'square-outline'} size={22} color={colors.magenta} />
        <Text style={{ flex: 1, fontSize: 14, color: colors.text, lineHeight: 20 }}>
          I agree to the{' '}
          <Text style={{ color: colors.magenta, fontWeight: '700' }} onPress={() => openPage(pageLink(config, 'terms'))}>
            terms
          </Text>{' '}
          and{' '}
          <Text style={{ color: colors.magenta, fontWeight: '700' }} onPress={() => openPage(pageLink(config, 'privacy'))}>
            privacy policy
          </Text>
          .
        </Text>
      </Pressable>
      {error ? <Notice text={error} /> : null}
      <Button title="Create account" onPress={() => submit()} busy={busy} disabled={!firstName || !email || !password} />
      <View style={{ height: space.sm }} />
      <Button title="Already have an account? Sign in" kind="plain" onPress={() => router.replace('/sign-in')} />
      {config?.human_check ? (
        <HumanCheck
          url={String(config.human_check)}
          visible={checking}
          onClose={() => setChecking(false)}
          onToken={(t) => {
            setChecking(false);
            submit(t);
          }}
        />
      ) : null}
    </Screen>
  );
}
