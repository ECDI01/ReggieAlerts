import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { OfferCard } from '../../components/OfferCard';
import { Button, Choice, Field, Label, Notice, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { openCheckoutIfAny } from '../../lib/checkout';
import { toOptions } from '../../lib/helpers';
import { openPage, pageLink } from '../../lib/links';
import { useLoad } from '../../lib/useLoad';
import { colors, space } from '../../lib/theme';

export default function ApplyBusiness() {
  const { config, refreshMe, user } = useAuth();
  const cats = toOptions(config?.directory?.categories);
  const { data: offer } = useLoad(() => api.get('biz/offer'));
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const [agree, setAgree] = useState(false);
  const [f, setF] = useState<Record<string, string>>({
    business: '',
    category: '',
    contact: String(user?.first_name ?? ''),
    phone: String(user?.phone ?? ''),
    email: String(user?.email ?? ''),
    website: '',
    address: '',
    suburb: '',
    postcode: '',
    abn: '',
    services: '',
    hours: '',
    description: '',
  });
  const [quotes, setQuotes] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!agree) return setError('Please agree to the listing guidelines and terms.');
    setBusy(true);
    setError(null);
    try {
      const r = await api.post('biz/apply', { ...f, quotes: quotes ? 1 : 0, cycle, agree: 1 });
      refreshMe();
      const paying = await openCheckoutIfAny(r);
      setDone(
        r?.message ??
          (paying
            ? 'Your listing has been created. Finish adding your card in the page that opened — you won’t be charged until your free days are up.'
            : 'Your listing has been created and is now on Reggie.'),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Listed' }} />
        <Notice kind="ok" text={done} />
        <Button title="See my business" onPress={() => router.replace('/business')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'List your business' }} />
      <Label>How would you like to pay?</Label>
      <Choice
        options={[
          { value: 'monthly', label: 'Monthly' },
          { value: 'annual', label: 'Yearly (more free days)' },
        ]}
        value={cycle}
        onChange={setCycle}
      />
      <OfferCard offer={offer} cycle={cycle} />
      <Field label="Business name" value={f.business} onChangeText={set('business')} />
      {cats.length ? (
        <>
          <Label>Category</Label>
          <Choice options={cats} value={f.category} onChange={set('category')} />
        </>
      ) : (
        <Field label="Category" value={f.category} onChangeText={set('category')} placeholder="e.g. Mechanic" />
      )}
      <Field label="Your name" value={f.contact} onChangeText={set('contact')} />
      <Field label="Business phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <Field label="Website (optional)" value={f.website} onChangeText={set('website')} autoCapitalize="none" />
      <Field label="Street address" value={f.address} onChangeText={set('address')} />
      <Field label="Suburb" value={f.suburb} onChangeText={set('suburb')} />
      <Field label="Postcode" value={f.postcode} onChangeText={set('postcode')} keyboardType="number-pad" maxLength={4} />
      <Field label="ABN (optional)" value={f.abn} onChangeText={set('abn')} keyboardType="number-pad" />
      <Field label="About your business" value={f.description} onChangeText={set('description')} multiline hint="A sentence or two for customers." />
      <Field label="Services (one per line, optional)" value={f.services} onChangeText={set('services')} multiline />
      <Field label="Opening hours (one per line, optional)" value={f.hours} onChangeText={set('hours')} multiline placeholder={'Mon-Fri 7:30am-5pm\nSat 8am-12pm'} />
      <Pressable onPress={() => setQuotes(!quotes)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: space.md }}>
        <Ionicons name={quotes ? 'checkbox' : 'square-outline'} size={22} color={colors.magenta} />
        <Text style={{ flex: 1, fontSize: 14, color: colors.text }}>Let customers ask for quotes</Text>
      </Pressable>
      <Pressable onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: space.lg }}>
        <Ionicons name={agree ? 'checkbox' : 'square-outline'} size={22} color={colors.magenta} />
        <Text style={{ flex: 1, fontSize: 14, color: colors.text, lineHeight: 20 }}>
          I agree to the{' '}
          <Text style={{ color: colors.magenta, fontWeight: '700' }} onPress={() => openPage(pageLink(config, 'guidelines'))}>
            listing guidelines
          </Text>{' '}
          and{' '}
          <Text style={{ color: colors.magenta, fontWeight: '700' }} onPress={() => openPage(pageLink(config, 'terms'))}>
            terms
          </Text>
          .
        </Text>
      </Pressable>
      {error ? <Notice text={error} /> : null}
      <Button title="List my business" onPress={submit} busy={busy} disabled={!f.business || !f.category || !f.phone || !f.suburb} />
    </Screen>
  );
}
