import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { SignInPrompt } from '../components/SignInPrompt';
import { Btn, Card, Note, Screen, Section, Toggle } from '../components/ui';
import { errorText } from '../lib/api';
import { pushState, testPush, turnOffPush, turnOnPush, type PushState } from '../lib/push';
import { useSession } from '../lib/session';
import { C, F, S } from '../lib/theme';

export default function NotificationSettings() {
  const { user } = useSession();
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState('');

  useFocusEffect(
    useCallback(() => {
      pushState()
        .then(setState)
        .catch(() => setState('unsupported'));
    }, []),
  );

  if (!user)
    return (
      <Screen back title="Notifications">
        <SignInPrompt icon="bell" title="Get notified" body="Sign in to get notifications about your cars, messages, bookings and groups." next="/notifications" />
      </Screen>
    );

  const flip = async (v: boolean) => {
    setBusy('flip');
    try {
      if (v) {
        const r = await turnOnPush();
        if (!r.ok) Alert.alert('Notifications', r.reason || 'Could not turn them on.');
      } else {
        await turnOffPush();
      }
      setState(await pushState());
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const test = async () => {
    setBusy('test');
    try {
      const r = await testPush();
      Alert.alert('Test sent', `${r.message} It can take a few seconds to arrive.`);
    } catch (e) {
      Alert.alert('Not sent', errorText(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen back title="Notifications">
      {state === 'unsupported' ? <Note>Notifications only work in the app on a real phone.</Note> : null}
      {state === 'blocked' ? (
        <Card>
          <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>Notifications are blocked</Text>
          <Text style={{ fontSize: F.small, color: C.sub }}>Your phone has notifications switched off for Reggie Alerts. Turn them on in your phone's settings, then come back here.</Text>
          <Btn kind="line" icon="settings" label="Open phone settings" onPress={() => Linking.openSettings()} />
        </Card>
      ) : null}
      {state === 'on' || state === 'off' ? (
        <Card>
          <Toggle label="Notifications on this phone" value={state === 'on'} onChange={flip} disabled={busy === 'flip'} />
          {state === 'on' ? <Btn kind="line" icon="send" label="Send a test notification" busy={busy === 'test'} onPress={test} /> : null}
        </Card>
      ) : null}
      <Section title="What you'll be told about">
        {[
          ['Your cars', 'Messages about your car, sightings and stolen car alerts'],
          ['Messages', 'Replies from car sellers, businesses and the Reggie team'],
          ['Bookings', 'Quotes, confirmed bookings and reminders'],
          ['Groups', 'Events you are going to, raffles and replies to your posts'],
          ['Your business', 'New quote requests, bookings and reviews'],
        ].map(([t, d]) => (
          <View key={t} style={{ gap: 2, paddingVertical: 6 }}>
            <Text style={{ fontWeight: '800', color: C.text }}>{t}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>{d}</Text>
          </View>
        ))}
      </Section>
      <Note>Stolen car alerts use their own louder notification channel on Android. You can change sounds for each kind in your phone's settings.</Note>
      <View style={{ height: S.md }} />
    </Screen>
  );
}
