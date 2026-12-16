import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Text } from 'react-native';
import { Button, Choice, Field, Label, Notice, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { colors } from '../lib/theme';

const TOPICS = [
  ['general', 'General'],
  ['account', 'My account'],
  ['stolen', 'Stolen vehicle'],
  ['message', 'A message I got'],
  ['business', 'Business listing'],
  ['sales', 'Cars for sale'],
  ['privacy', 'Privacy'],
  ['app', 'The app'],
  ['other', 'Something else'],
].map(([value, label]) => ({ value, label }));

export default function Contact() {
  const { signedIn, user, config } = useAuth();
  const teamEmail = String(config?.contact?.email || 'ecdi@mail.com');
  const [topic, setTopic] = useState('general');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const send = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post('contact', {
        topic,
        message,
        email: signedIn ? String(user?.email ?? '') : email,
      });
      setMsg({ kind: 'ok', text: 'Thanks — the Reggie Alerts team will get back to you by email.' });
      setMessage('');
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Contact us' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <P muted style={{ marginBottom: 12 }}>
        Send us a message below, or email{' '}
        <Text style={{ fontWeight: '800', color: colors.magenta }} onPress={() => Linking.openURL(`mailto:${teamEmail}`)} accessibilityRole="link">
          {teamEmail}
        </Text>
        . We reply by email and don't take phone calls.
      </P>
      <Label>What's it about?</Label>
      <Choice options={TOPICS} value={topic} onChange={setTopic} />
      {!signedIn ? (
        <>
          <Field label="Your email (so we can reply, no name needed)" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        </>
      ) : null}
      <Field label="Message" value={message} onChangeText={setMessage} multiline />
      <Button title="Send" onPress={send} busy={busy} disabled={!message || (!signedIn && !email)} />
    </Screen>
  );
}
