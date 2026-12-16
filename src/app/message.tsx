import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { HumanCheck } from '../components/HumanCheck';
import { Button, Card, Field, Label, Notice, P, Plate, Screen, Select, Toggle } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toOptions } from '../lib/helpers';
import { colors, radius, space } from '../lib/theme';

const FALLBACK_TYPES = [
  { value: 'lightson', label: 'Lights left on' },
  { value: 'tyre', label: 'You have a flat tyre' },
  { value: 'window', label: 'Your window is down' },
  { value: 'move', label: 'Please move your vehicle' },
  { value: 'check', label: 'Please check your vehicle' },
  { value: 'accident', label: 'I witnessed your accident' },
  { value: 'damage', label: 'I witnessed damage to your vehicle' },
  { value: 'other', label: 'Other reason - Please contact me' },
];

export default function SendMessage() {
  const { rego, state, photo, desc } = useLocalSearchParams<{ rego: string; state: string; photo?: string; desc?: string }>();
  const { config, signedIn, user } = useAuth();
  const types = config?.message_types ? toOptions(config.message_types) : FALLBACK_TYPES;
  const [type, setType] = useState(types[0]?.value ?? 'other');
  const [message, setMessage] = useState(() => String(config?.message_starters?.[types[0]?.value ?? ''] ?? ''));
  const [name, setName] = useState('');
  // Members choose whether the owner sees their name; otherwise it says "From a registered member".
  const [showName, setShowName] = useState(false);
  const [email, setEmail] = useState('');
  const starters: Record<string, string> = config?.message_starters ?? {};
  // Fill the message box with ready-to-send wording until the person types their own.
  const [typed, setTyped] = useState(false);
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
        sender_name: signedIn ? '' : name,
        show_name: signedIn && showName ? 1 : 0,
        sender_contact: signedIn ? '' : email,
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
      <View style={{ flex: 1, backgroundColor: colors.page, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
        <Stack.Screen options={{ title: 'Message sent' }} />
        <View
          accessible
          accessibilityLabel="Message sent"
          style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: colors.magenta, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg }}
        >
          <Ionicons name="checkmark" size={80} color={colors.white} />
        </View>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center' }}>Message sent.</Text>
        <Text style={{ fontSize: 17, color: colors.text, textAlign: 'center', marginTop: space.sm, marginBottom: space.xl }}>
          Thanks for looking out for your community.
        </Text>
        <Button title="Done" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
      </View>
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
        <Plate center text={String(rego ?? '')} state={String(state ?? '')} />
        {desc ? <P style={{ fontWeight: '700', marginTop: space.sm }}>{desc}</P> : null}
        <P muted style={{ marginTop: space.sm }}>
          The owner never sees your contact details unless you choose to share them in your message.
        </P>
      </Card>
      <Label>What's happening?</Label>
      <Select
        options={types}
        value={type}
        onChange={(t) => {
          setType(t);
          if (!typed || !message.trim()) {
            setMessage(String(starters[t] ?? ''));
            setTyped(false);
          }
        }}
        title="What's happening?"
        kind="primary"
        style={{ marginBottom: space.md }}
      />
      <Field
        label="Message"
        value={message}
        onChangeText={(t) => {
          setMessage(t);
          setTyped(true);
        }}
        multiline
        placeholder="e.g. Your headlights are on in the Woolworths car park, level 2."
        hint="At least 10 characters."
      />
      {signedIn ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, marginBottom: space.md }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Show my name to the owner</Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>
              {showName ? `They'll see it's from ${String(user?.first_name || 'you')}.` : 'They\'ll see "From a registered member".'}
            </Text>
          </View>
          <Toggle value={showName} onValueChange={setShowName} accessibilityLabel="Show my name to the owner" />
        </View>
      ) : null}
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
