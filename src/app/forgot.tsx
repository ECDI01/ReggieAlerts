import React, { useState } from 'react';
import { View } from 'react-native';
import { Btn, Field, FormError, H1, Note, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');

  const go = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Please enter the email you signed up with.');
    setBusy(true);
    setErr('');
    try {
      const r = await api.post<{ message?: string }>('app/forgot', { email: email.trim() });
      setDone(r?.message || 'If that email has an account, we\'ve sent a link to reset your password. Check your inbox and spam folder.');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Reset password" back>
      <View style={{ gap: 6 }}>
        <H1>Forgot your password?</H1>
        <P sub>We'll email you a link to choose a new one.</P>
      </View>
      {done ? (
        <Note kind="ok" title="Check your email">
          {done}
        </Note>
      ) : (
        <>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <FormError message={err} />
          <Btn label="Send reset link" busy={busy} onPress={go} />
        </>
      )}
    </Screen>
  );
}
