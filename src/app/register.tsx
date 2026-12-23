import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { HumanCheck } from '../components/HumanCheck';
import { Btn, Field, FormError, H1, Note, P, Screen, Toggle } from '../components/ui';
import { errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { C, F } from '../lib/theme';

export default function Register() {
  const { register, config } = useSession();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [check, setCheck] = useState(false);

  const go = async (cf_token?: string) => {
    if (!/^[A-Za-z0-9]{3,20}$/.test(username)) return setErr('Usernames are 3 to 20 letters or numbers, with no spaces.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Please enter a valid email address.');
    if (password.length < 10) return setErr('Use a password of at least 10 characters.');
    if (!agree) return setErr('Please agree to the Terms of Service and Privacy Policy.');
    if (config?.human_check && !cf_token) return setCheck(true);
    setBusy(true);
    setErr('');
    try {
      await register({ username, email: email.trim(), password, cf_token });
      router.replace('/garage');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const link = (k: string) => () => config?.pages?.[k] && Linking.openURL(config.pages[k]);

  return (
    <Screen title="Create an account" back>
      <View style={{ gap: 6 }}>
        <H1>Join Reggie Alerts</H1>
        <P sub>Free for up to {config?.membership?.free_vehicles ?? 2} cars. We only ask for a username, email and password.</P>
      </View>
      <Note>Don't use your real name as your username. It's the only name other people ever see.</Note>
      <Field label="Username" value={username} onChangeText={(t) => setUsername(t.replace(/[^A-Za-z0-9]/g, '').slice(0, 20))} autoCapitalize="none" autoCorrect={false} hint="3 to 20 letters or numbers." />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" hint="Never shown to anyone. We send a link to confirm it." />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" hint="At least 10 characters." />
      <Toggle label="I agree to the terms" value={agree} onChange={setAgree} />
      <Text style={{ fontSize: F.small, color: C.sub, lineHeight: 19 }}>
        Read the{' '}
        <Text style={{ color: C.text, fontWeight: '800', textDecorationLine: 'underline' }} onPress={link('terms')}>
          Terms of Service
        </Text>{' '}
        and{' '}
        <Text style={{ color: C.text, fontWeight: '800', textDecorationLine: 'underline' }} onPress={link('privacy')}>
          Privacy Policy
        </Text>
        .
      </Text>
      <FormError message={err} />
      <Btn label="Create account" busy={busy} onPress={() => go()} />
      <Btn kind="ghost" label="Already have an account? Sign in" onPress={() => router.replace('/sign-in')} />
      {config?.human_check ? (
        <HumanCheck
          url={config.human_check}
          open={check}
          onClose={() => setCheck(false)}
          onToken={(t) => {
            setCheck(false);
            go(t);
          }}
        />
      ) : null}
    </Screen>
  );
}
