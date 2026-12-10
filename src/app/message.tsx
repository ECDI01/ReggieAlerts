import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image } from 'react-native';
import { HumanCheck } from '../components/HumanCheck';
import { Button, Card, Choice, Field, Label, Notice, P, Plate, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toOptions } from '../lib/helpers';
import { currentPosition } from '../lib/location';
import { colors, radius, space } from '../lib/theme';

const FALLBACK_TYPES = [
  { value: 'lights', label: 'Lights left on' },
  { value: 'blocking', label: 'Blocking access' },
  { value: 'damage', label: 'Damage' },
  { value: 'window', label: 'Window open' },
  { value: 'other', label: 'Something else' },
];

export default function SendMessage() {
  const { rego, state, photo, desc } = useLocalSearchParams<{ rego: string; state: string; photo?: string; desc?: string }>();
  const { config, signedIn, user } = useAuth();
  const types = config?.message_types ? toOptions(config.message_types) : FALLBACK_TYPES;
  const [type, setType] = useState(types[0]?.value ?? 'other');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [where, setWhere] = useState<{ lat: number; lng: number } | null>(null);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | boolean>(false);
  const [checking, setChecking] = useState(false);

  const needsCheck = !signedIn && !!config?.human_check;

  const submit = async (cf_token?: string) => {
    if (needsCheck && !cf_token) return setChecking(true);
    setBusy(true);
    setError(null);
    try {
      const r = await api.post('message', {
        rego,
        state,
        type,
        body: message,
        sender_name: signedIn ? String(user?.first_name ?? '') : name,
        sender_contact: signedIn ? '' : email,
        lat: where?.lat,
        lng: where?.lng,
        cf_token,
      });
      setSent(r?.message ?? true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Message sent' }} />
        <Notice kind="ok" text={typeof sent === 'string' ? sent : 'Your message is on its way to the owner. Thanks for looking out.'} />
        <Button title="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Message the owner' }} />
      <Card>
        {photo ? (
          <Image
            source={{ uri: String(photo) }}
            style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: colors.line, marginBottom: space.sm }}
            resizeMode="cover"
            accessibilityLabel={`Photo of ${desc || 'the car'}`}
          />
        ) : null}
        <Plate text={`${rego ?? ''} · ${state ?? ''}`} />
        {desc ? <P style={{ fontWeight: '700', marginTop: space.sm }}>{desc}</P> : null}
        <P muted style={{ marginTop: space.sm }}>
          The owner never sees your contact details unless you choose to share them in your message.
        </P>
      </Card>
      <Label>What's happening?</Label>
      <Choice options={types} value={type} onChange={setType} />
      <Field label="Message" value={message} onChangeText={setMessage} multiline placeholder="e.g. Your headlights are on in the Woolworths car park, level 2." hint="At least 10 characters." />
      <Button
        title={where ? 'Location added ✓' : 'Add where I am (optional)'}
        kind="outline"
        icon="location-outline"
        onPress={async () => {
          const r = await currentPosition();
          if ('error' in r) setLocMsg(r.error);
          else {
            setWhere(r);
            setLocMsg(null);
          }
        }}
      />
      {locMsg ? <Notice kind="warn" text={locMsg} /> : null}
      {!signedIn ? (
        <>
          <Field label="Your first name (optional)" value={name} onChangeText={setName} />
          <Field label="Phone or email (optional, so the owner can reply)" value={email} onChangeText={setEmail} autoCapitalize="none" />
        </>
      ) : null}
      {error ? <Notice text={error} /> : null}
      <Button title="Send message" icon="send" onPress={() => submit()} busy={busy} disabled={message.trim().length < 10} />
      {needsCheck ? (
        <HumanCheck
          url={String(config?.human_check)}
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
