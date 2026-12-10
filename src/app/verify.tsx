import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Button, Card, Field, H2, Notice, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { niceDate } from '../lib/helpers';
import { space } from '../lib/theme';

/** Check that a Reggie Alerts logbook certificate is genuine. */
export default function VerifyCertificate() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api.get('logbook/verify', { code: code.trim() }));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const ok = !!result?.found;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Check a certificate' }} />
      <P muted style={{ marginBottom: space.md }}>Enter the code printed on a Reggie Alerts logbook PDF to confirm it's genuine and up to date.</P>
      <Field value={code} onChangeText={setCode} placeholder="Certificate code" autoCapitalize="characters" autoCorrect={false} />
      <Button title="Check" onPress={check} busy={busy} disabled={!code} />
      {error ? <Notice text={error} /> : null}
      {result ? (
        <Card>
          <Notice kind={ok ? (result.current === false ? 'warn' : 'ok') : 'error'} text={ok ? (result.current === false ? 'Genuine, but the logbook has changed since this copy was made. Ask for a fresh copy.' : 'This is a genuine Reggie Alerts logbook.') : String(result.message ?? 'We could not find this certificate.')} />
          {ok ? (
            <>
              <H2>{String(result.vehicle)}</H2>
              <P muted>{[result.plate ? `Plate ending ${String(result.plate).replace(/\*/g, '')}` : '', result.state, result.verified ? 'verified owner' : ''].filter(Boolean).join(' · ')}</P>
              <P style={{ marginTop: space.sm }}>
                {result.entries} service record{result.entries === 1 ? '' : 's'}
                {result.workshop ? ` (${result.workshop} by businesses)` : ''}
                {result.first ? `, ${niceDate(result.first)} to ${niceDate(result.last)}` : ''}
              </P>
              {result.last_odo ? <P muted>Last odometer {Number(result.last_odo).toLocaleString('en-AU')} km</P> : null}
              <P muted>Copy made {niceDate(result.generated)}</P>
            </>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}
