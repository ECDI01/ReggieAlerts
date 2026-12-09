import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Button, Card, H2, Notice, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { turnOffPush, turnOnPush } from '../lib/push';
import { space } from '../lib/theme';

export default function NotificationSettings() {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | 'warn'; text: string } | null>(null);

  const run = async (what: 'on' | 'off' | 'test') => {
    setBusy(what);
    setMsg(null);
    try {
      if (what === 'on') {
        const r = await turnOnPush();
        setMsg(r.ok ? { kind: 'ok', text: 'Notifications are on for this phone.' } : { kind: 'warn', text: r.reason ?? 'Could not turn on notifications.' });
      } else if (what === 'off') {
        await turnOffPush();
        setMsg({ kind: 'ok', text: 'Notifications are off for this phone.' });
      } else {
        await api.post('app/push/test');
        setMsg({ kind: 'ok', text: 'Test sent — it should arrive in a few seconds.' });
      }
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Notifications' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <H2>On this phone</H2>
        <P muted style={{ marginBottom: space.md }}>
          Get a notification when someone messages you about your car, a workshop adds a logbook entry, a buyer replies, or a
          stolen car is reported.
        </P>
        <Button title="Turn on notifications" icon="notifications" onPress={() => run('on')} busy={busy === 'on'} />
        <Button title="Send a test" kind="outline" onPress={() => run('test')} busy={busy === 'test'} />
        <Button title="Turn off for this phone" kind="plain" onPress={() => run('off')} busy={busy === 'off'} />
      </Card>
    </Screen>
  );
}
