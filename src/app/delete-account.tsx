import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Btn, Field, FormError, H1, Note, P, Screen } from '../components/ui';
import { api, errorText, saveToken } from '../lib/api';
import { useSession } from '../lib/session';

export default function DeleteAccount() {
  const { signOut } = useSession();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = () => {
    if (!password) return setErr('Enter your password to confirm.');
    Alert.alert('Delete your account?', 'Your cars, logbooks, messages and listings are deleted for good. This can\'t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          setErr('');
          try {
            await api.post('app/delete-account', { password });
            await saveToken(null);
            await signOut();
            router.dismissTo('/');
          } catch (e) {
            setErr(errorText(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <Screen title="Delete account" back>
      <H1>Delete your account</H1>
      <P sub>This deletes your account and everything in it: your cars, logbooks, fuel records, reminders, messages and car sale listings.</P>
      <Note kind="warn">If you have a paid business listing through the App Store or Google Play, cancel the subscription in your store settings too.</Note>
      <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <FormError message={err} />
      <Btn label="Delete my account" busy={busy} onPress={go} />
    </Screen>
  );
}
