import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { OfferCard } from '../../components/OfferCard';
import { Button, Choice, Field, Label, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { openCheckoutIfAny } from '../../lib/checkout';
import { openPage, pageLink } from '../../lib/links';
import { useLoad } from '../../lib/useLoad';
import { colors, space } from '../../lib/theme';

export default function ClaimBusiness() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, config, refreshMe } = useAuth();
  const { data: offer } = useLoad(() => api.get('biz/offer'));
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const [agree, setAgree] = useState(false);
  const [f, setF] = useState({ name: String(user?.first_name ?? ''), role: '', email: String(user?.email ?? ''), phone: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!agree) return setError('Please agree to the terms.');
    setBusy(true);
    setError(null);
    try {
      const r = await api.post(`directory/${id}/claim`, { ...f, cycle, agree: 1 });
      refreshMe();
      const paying = await openCheckoutIfAny(r);
      setDone(r?.message ?? (paying ? 'Claim sent. Finish adding your card in the page that opened.' : 'Claim sent. We’ll check it and let you know.'));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Claim sent' }} />
        <Notice kind="ok" text={done} />
        <Button title="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Claim this business' }} />
      <P muted style={{ marginBottom: space.md }}>We check every claim to make sure it comes from the business owner or manager.</P>
      <Label>How would you like to pay?</Label>
      <Choice options={[{ value: 'monthly', label: 'Monthly' }, { value: 'annual', label: 'Yearly' }]} value={cycle} onChange={setCycle} />
      <OfferCard offer={offer} cycle={cycle} />
      <Field label="Your name" value={f.name} onChangeText={set('name')} />
      <Field label="Your role" value={f.role} onChangeText={set('role')} placeholder="e.g. Owner, Manager" />
      <Field label="Business email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <Field label="Business phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Field label="Anything that helps us confirm (optional)" value={f.note} onChangeText={set('note')} multiline />
      <Pressable onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: space.lg }}>
        <Ionicons name={agree ? 'checkbox' : 'square-outline'} size={22} color={colors.magenta} />
        <Text style={{ flex: 1, fontSize: 14, color: colors.text }}>
          I agree to the{' '}
          <Text style={{ color: colors.magenta, fontWeight: '700' }} onPress={() => openPage(pageLink(config, 'terms'))}>
            terms
          </Text>
          .
        </Text>
      </Pressable>
      {error ? <Notice text={error} /> : null}
      <Button title="Send claim" onPress={submit} busy={busy} disabled={!f.name || !f.email} />
    </Screen>
  );
}
