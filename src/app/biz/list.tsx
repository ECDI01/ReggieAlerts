import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Btn, Card, Field, FormError, Icon, Loading, Note, Screen, Section, Select, Toggle } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

type Offer = { free_life: { total: number; left: number }; price: number; standard: number; year_price: number; trial_days: { monthly: number; annual: number } };
type Cats = { categories: { key: string; label: string }[] };

export default function ListBusiness() {
  const { user, config } = useSession();
  const offer = useLoad<Offer>(() => api.get('biz/offer'), []);
  const cats = useLoad<Cats>(() => api.get('directory', { per_page: 1 }), []);
  const [f, setF] = useState({ business: '', category: '', description: '', suburb: '', postcode: '', state: 'QLD', address: '', areas: '', phone: '', email: user?.email ?? '', website: '', abn: '', services: '', hours: '' });
  const [quotes, setQuotes] = useState(true);
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ message: string; live: boolean } | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  if (!user)
    return (
      <Screen back title="List your business">
        <SignInPrompt icon="briefcase" title="List your business" body="Create a free Reggie Alerts account (or sign in), then add your business. Customers can then find you, send quote requests and book times." next="/biz/list" />
      </Screen>
    );
  if (done)
    return (
      <Screen back title="List your business">
        <View style={{ alignItems: 'center', gap: S.md, paddingVertical: S.xl }}>
          <View style={{ width: 72, height: 72, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={40} color={C.white} />
          </View>
          <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text, textAlign: 'center' }}>{done.live ? "You're listed!" : 'Application sent'}</Text>
          <Text style={{ fontSize: F.body, color: C.text, textAlign: 'center' }}>{done.message}</Text>
          <Btn label="Open business dashboard" onPress={() => router.replace('/biz')} style={{ alignSelf: 'stretch' }} />
        </View>
      </Screen>
    );

  const o = offer.data;
  const freeLife = !!o && o.free_life.left > 0;
  const price = (n: number) => `$${n % 1 ? n.toFixed(2) : n}`;

  const send = async () => {
    setErr('');
    if (!agree) return setErr('Please tick the box to confirm the details and agree to the terms.');
    setBusy(true);
    try {
      const r = await api.post<{ message: string; url?: string }>('biz/apply', { ...f, quotes: quotes ? 1 : 0, cycle, agree: 1 });
      setDone({ message: r.message, live: !!r.url });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="List your business" footer={<Btn icon="check" label={freeLife ? 'List my business free' : 'List my business'} busy={busy} onPress={send} />}>
      {offer.loading && !o ? <Loading /> : null}
      {o ? (
        <Card style={{ backgroundColor: C.black, borderColor: C.black }}>
          {freeLife ? (
            <>
              <Text style={{ color: C.red, fontWeight: '900', fontSize: F.small, letterSpacing: 1 }}>FOUNDING BUSINESSES</Text>
              <Text style={{ color: C.white, fontWeight: '900', fontSize: F.title }}>Free for life</Text>
              <Text style={{ color: '#CFCFCF', fontSize: F.small }}>
                Only {o.free_life.left} of the first {o.free_life.total} free spots left. You're never charged while you keep your account.
              </Text>
            </>
          ) : (
            <>
              <Text style={{ color: '#CFCFCF', fontSize: F.small }}>
                <Text style={{ textDecorationLine: 'line-through' }}>{price(o.standard)}/month</Text>
              </Text>
              <Text style={{ color: C.white, fontWeight: '900', fontSize: F.title }}>{price(o.price)}/month, locked in</Text>
              <Text style={{ color: '#CFCFCF', fontSize: F.small }}>
                {o.trial_days.monthly} days free monthly, or {o.trial_days.annual} days free yearly ({price(o.year_price)}/year). You subscribe in the app before your free days end.
              </Text>
            </>
          )}
        </Card>
      ) : null}

      <Section title="About the business">
        <Field label="Business name" value={f.business} onChangeText={set('business')} maxLength={160} />
        <Select label="Service type" value={f.category} options={[{ value: '', label: 'Choose one' }, ...(cats.data?.categories ?? []).map((c) => ({ value: c.key, label: c.label }))]} onChange={set('category')} />
        <Field label="Describe the business" value={f.description} onChangeText={set('description')} multiline maxLength={1500} style={{ minHeight: 110, textAlignVertical: 'top' }} placeholder="What you do, what cars you work on, anything that makes you stand out." />
        <Field label="Services" optional value={f.services} onChangeText={set('services')} multiline style={{ minHeight: 80, textAlignVertical: 'top' }} placeholder={'One per line, e.g.\nLogbook servicing\nBrakes'} />
        <Field label="Opening hours" optional value={f.hours} onChangeText={set('hours')} multiline style={{ minHeight: 80, textAlignVertical: 'top' }} placeholder={'e.g.\nMon–Fri 7:30am–5pm\nSat 8am–12pm'} />
        <Field label="ABN" optional value={f.abn} onChangeText={set('abn')} keyboardType="number-pad" maxLength={20} />
      </Section>

      <Section title="Where">
        <Field label="Suburb or town" value={f.suburb} onChangeText={set('suburb')} maxLength={80} />
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={{ flex: 1 }}>
            <Field label="Postcode" optional value={f.postcode} onChangeText={set('postcode')} keyboardType="number-pad" maxLength={4} />
          </View>
          <View style={{ flex: 1 }}>
            <Select label="State" value={f.state} options={config?.states ?? ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT']} onChange={set('state')} />
          </View>
        </View>
        <Field label="Street address" optional value={f.address} onChangeText={set('address')} maxLength={160} hint="Leave empty if you're mobile or work from home." />
        <Field label="Areas you service" optional value={f.areas} onChangeText={set('areas')} maxLength={400} placeholder="e.g. Cairns, Gordonvale, Edmonton" />
      </Section>

      <Section title="Business contact details">
        <Field label="Business phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={40} />
        <Field label="Business email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <Field label="Website" optional value={f.website} onChangeText={set('website')} keyboardType="url" autoCapitalize="none" autoCorrect={false} />
        <Toggle label="Take quote requests and bookings through Reggie" value={quotes} onChange={setQuotes} />
      </Section>

      {!freeLife ? (
        <Section title="How you'll pay">
          <Select
            label="Plan"
            value={cycle}
            options={[
              { value: 'monthly', label: `Monthly${o ? ` · ${price(o.price)}/month · ${o.trial_days.monthly} days free` : ''}` },
              { value: 'annual', label: `Yearly${o ? ` · ${price(o.year_price)}/year · ${o.trial_days.annual} days free` : ''}` },
            ]}
            onChange={(v) => setCycle(v as 'monthly' | 'annual')}
          />
        </Section>
      ) : null}

      <Toggle label="These details are correct, and I agree to the terms and community guidelines." value={agree} onChange={setAgree} />
      <FormError message={err} />
      <Note>Listings use your business name only. We never show a person's name.</Note>
      <View style={{ height: S.md }} />
    </Screen>
  );
}
