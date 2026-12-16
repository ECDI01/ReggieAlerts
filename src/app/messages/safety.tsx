import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Button, Card, Choice, H2, Label, Loading, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { niceDate } from '../../lib/helpers';
import { useLoad } from '../../lib/useLoad';
import { space } from '../../lib/theme';

/** Pause messages about my cars, and unblock senders. */
export default function Safety() {
  const { data, loading, error, reload } = useLoad(() => api.get('inbox/safety'));
  const [pause, setPause] = useState('24h');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const save = async (body: any, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post('inbox/safety', body);
      setMsg({ kind: 'ok', text: ok });
      reload();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;
  if (error || !data) return <Screen><Notice text={error ?? 'Could not load'} onRetry={reload} /></Screen>;
  const until = data.paused_until === 'indefinite' ? 'until you turn them back on' : `until ${niceDate(data.paused_until)}`;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Message safety' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <H2>Pause messages</H2>
        {data.paused ? (
          <>
            <P style={{ marginBottom: space.md }}>Messages are paused {until}. Nobody can message your cars. Senders are told to call 000 or Policelink if it's urgent.</P>
            <Button title="Turn messages back on" busy={busy} onPress={() => save({ pause: 'off' }, 'Messages are back on.')} />
          </>
        ) : (
          <>
            <P muted style={{ marginBottom: space.md }}>Getting pranks? Pause all messages about your cars for a while.</P>
            <Label>For how long?</Label>
            <Choice
              options={[
                { value: '24h', label: '24 hours' },
                { value: '7d', label: '7 days' },
                { value: '30d', label: '30 days' },
                { value: 'on', label: 'Until I turn them on' },
              ]}
              value={pause}
              onChange={setPause}
            />
            <Button title="Pause messages" kind="dark" busy={busy} onPress={() => save({ pause }, 'Messages paused.')} />
          </>
        )}
      </Card>
      <Card>
        <H2>Blocked senders</H2>
        <P muted style={{ marginBottom: space.md }}>
          {data.blocked ? `You have blocked ${data.blocked} sender${data.blocked === 1 ? '' : 's'}.` : "You haven't blocked anyone. Nobody is blocked automatically; when you mark a message as a Fake report you can choose to block that sender."}
        </P>
        {data.blocked ? (
          <Button
            title="Unblock everyone"
            kind="outline"
            onPress={() =>
              Alert.alert('Unblock everyone you have blocked?', 'They will be able to message your cars again.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Unblock all', onPress: () => save({ unblock_all: true }, 'Unblocked.') },
              ])
            }
          />
        ) : null}
      </Card>
      <P muted style={{ fontSize: 13 }}>If someone is using Reggie Alerts to harass or frighten you, contact police: 000 in an emergency, otherwise Policelink 131 444.</P>
    </Screen>
  );
}
