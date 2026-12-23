import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, ErrorBox, FormError, H1, Loading, Note, P, Screen, Section, Tag, Toggle } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { openCheckout } from '../../lib/checkout';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';
import { Stepper } from '../../components/Stepper';

type Raffle = {
  id: number;
  title: string;
  about: string;
  prizes: string[];
  price: string;
  price_cents: number;
  max: number;
  left: number;
  sold: number;
  per_person: number;
  draw: string;
  status: string;
  selling: boolean;
  card: boolean;
  pay_info: string;
  association: string;
  permit: string;
  state: string;
  fingerprint: string;
  drawn: string;
  winners: { id: number; prize: string; number: number; user: string; status: string }[];
  group: { name: string; slug: string } | null;
  mine?: { ref: string; qty: number; status?: string; numbers?: (number | string)[] }[];
};

export default function RafflePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: r, error, loading, refreshing, reload, pull } = useLoad<Raffle>(() => api.get(`groups/raffle/${id}`), [id]);
  const [qty, setQty] = useState(1);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (loading && !r) return <Screen back title="Raffle"><Loading /></Screen>;
  if (error || !r) return <Screen back title="Raffle"><ErrorBox message={error || 'Raffle not found.'} onRetry={reload} /></Screen>;

  const buy = async () => {
    if (!adult) return setErr('Please confirm you\'re 18 or over.');
    setBusy(true);
    setErr('');
    try {
      const res = await api.post<{ checkout_url?: string; message?: string }>(`groups/raffle/${r.id}/buy`, { qty, adult: 1 });
      if (res.checkout_url) await openCheckout(res.checkout_url);
      else if (res.message) Alert.alert('Raffle', res.message);
      await reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const orders = r.mine ?? [];
  const max = Math.max(1, Math.min(r.left || 100, r.per_person || 100, 100));

  return (
    <Screen back title="Raffle" refreshing={refreshing} onRefresh={pull}>
      <View style={{ gap: 6 }}>
        <Tag label={r.selling ? 'TICKETS ON SALE' : r.status === 'drawn' ? 'DRAWN' : 'SALES CLOSED'} kind={r.selling ? 'red' : 'line'} />
        <H1>{r.title}</H1>
        {r.group ? <Text style={{ color: C.red, fontWeight: '800' }}>{r.group.name}</Text> : null}
      </View>
      <Card>
        <Text style={{ fontSize: F.body, color: C.text }}>
          <Text style={{ fontWeight: '900' }}>{r.price}</Text> a ticket · {r.left} of {r.max} left
        </Text>
        <Text style={{ fontSize: F.small, color: C.sub }}>Draw: {r.draw}</Text>
        {r.per_person ? <Text style={{ fontSize: F.small, color: C.sub }}>Limit {r.per_person} tickets per person</Text> : null}
      </Card>
      {r.about ? <P>{r.about}</P> : null}
      {r.prizes?.length ? (
        <Section title="Prizes">
          {r.prizes.map((p, i) => (
            <Text key={i} style={{ fontSize: F.body, color: C.text }}>
              {i + 1}. {p}
            </Text>
          ))}
        </Section>
      ) : null}

      {orders.length ? (
        <Section title="Your tickets">
          {orders.map((o) => (
            <Card key={o.ref}>
              <Text style={{ fontWeight: '900', color: C.text }}>
                {o.qty} ticket{o.qty === 1 ? '' : 's'} · Ref {o.ref}
              </Text>
              {o.numbers?.length ? <Text style={{ color: C.sub }}>Numbers: {o.numbers.join(', ')}</Text> : null}
              {o.status && o.status !== 'paid' ? <Text style={{ color: C.red, fontSize: F.small }}>Waiting for the group to confirm payment</Text> : null}
            </Card>
          ))}
        </Section>
      ) : null}

      {r.winners?.length ? (
        <Section title="Winners">
          {r.winners.filter((w) => w.status !== 'redrawn').map((w) => (
            <Text key={w.id} style={{ fontSize: F.body, color: C.text }}>
              {w.prize ? `${w.prize}: ` : ''}ticket {w.number}
              {w.user ? ` · ${w.user}` : ''}
            </Text>
          ))}
          {r.drawn ? <P sub>Drawn {r.drawn}</P> : null}
        </Section>
      ) : null}

      {r.selling ? (
        <Section title="Buy tickets">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: F.body, fontWeight: '800' }}>How many?</Text>
            <Stepper n={qty} max={max} onChange={(n) => setQty(Math.max(1, n))} />
          </View>
          <Toggle label="I'm 18 or over" value={adult} onChange={setAdult} />
          <FormError message={err} />
          <Btn icon="gift" busy={busy} label={r.price_cents ? `Buy ${qty} · $${((qty * r.price_cents) / 100).toFixed(2)}` : `Get ${qty} free ticket${qty === 1 ? '' : 's'}`} onPress={buy} />
          {r.price_cents && r.card ? <P sub>You pay on a secure Stripe page.</P> : null}
          {r.pay_info ? <Note title="How to pay">{r.pay_info}</Note> : null}
        </Section>
      ) : null}

      <View style={{ gap: 2, marginTop: S.sm }}>
        {r.association ? <Text style={{ fontSize: 12, color: C.sub }}>Run by {r.association}</Text> : null}
        {r.permit ? <Text style={{ fontSize: 12, color: C.sub }}>Permit {r.permit} ({r.state})</Text> : null}
        {r.fingerprint ? <Text style={{ fontSize: 12, color: C.sub }}>Draw check code: {r.fingerprint}</Text> : null}
      </View>
    </Screen>
  );
}
