import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { OfferCard } from '../../components/OfferCard';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Badge, Button, Card, H2, Loading, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { money, niceDate } from '../../lib/helpers';
import { openPage } from '../../lib/links';
import { useLoad } from '../../lib/useLoad';
import { space } from '../../lib/theme';

/** My business: listings this member manages, payment, and Customer logbooks. */
export default function MyBusinesses() {
  const { signedIn, me, refreshMe } = useAuth();
  const { data: offer, loading } = useLoad(async () => {
    refreshMe();
    return api.get('biz/offer');
  });
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const mine: any[] = me?.my_biz?.items ?? [];
  const claims: any[] = me?.my_biz?.claims ?? [];

  const billing = async (b: any, kind: 'pay' | 'billing') => {
    setBusy(`${kind}-${b.id}`);
    setMsg(null);
    try {
      const r = await api.post(`my-business/${b.id}/${kind}`);
      await openPage(r?.checkout_url ?? r?.url);
      refreshMe();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const payLine = (b: any) => {
    const g = b.billing;
    if (b.plan === 'gifted') return b.gift_until ? `Free listing until ${niceDate(b.gift_until)}` : 'Free listing';
    if (b.plan !== 'paid') return '';
    if (g?.card) {
      if (g.past_due) return "Your last payment didn't go through. Please update your card.";
      if (g.cancels_on) return `Automatic payment cancelled. Listing stays live until ${niceDate(g.cancels_on)}.`;
      if (b.trial_until) return `Card saved. Free until ${niceDate(b.trial_until)}, then paid automatically.`;
      return `Paid automatically by card${b.paid_until ? `. Next payment ${niceDate(b.paid_until)}` : ''}.`;
    }
    if (b.trial_until) return `Free until ${niceDate(b.trial_until)}. Add a card to keep your listing live after that.`;
    if (b.paid_until) return `Paid until ${niceDate(b.paid_until)}.`;
    if (b.pay_due) return `Payment due by ${niceDate(b.pay_due)}.`;
    return '';
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'My business' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}

      {me?.user?.is_mech ? (
        <Card>
          <H2>Customer logbooks</H2>
          <P muted style={{ marginBottom: space.sm }}>Add services and repairs to your customers' logbooks. They allow you first and accept each entry.</P>
          <Button title="Open Customer logbooks" icon="document-text-outline" onPress={() => router.push('/business/logbooks')} />
        </Card>
      ) : null}

      {mine.map((b) => (
        <Card key={String(b.id)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <H2 style={{ flex: 1 }}>{String(b.name)}</H2>
            {b.status === 'publish' ? <Badge text="Live" kind="ok" /> : b.lapsed ? <Badge text="Paused" kind="warn" /> : <Badge text="Waiting for approval" kind="warn" />}
          </View>
          {b.plan === 'paid' && b.price ? <P muted>{money(b.cycle === 'annual' ? b.year_price : b.price)} {b.cycle === 'annual' ? 'a year' : 'a month'}, locked in</P> : null}
          {payLine(b) ? <P style={{ marginTop: 4, fontWeight: b.billing?.past_due ? '800' : '400' }}>{payLine(b)}</P> : null}
          {b.billing?.mode === 'test' && b.billing?.can_pay ? <P muted style={{ fontSize: 12 }}>Test mode: use card 4242 4242 4242 4242, any future date, any CVC.</P> : null}
          <P muted style={{ marginTop: 4 }}>
            {b.reviews ? `★ ${Number(b.rating).toFixed(1)} (${b.reviews}) · ` : ''}
            {b.saves ? `${b.saves} saves · ` : ''}
            {(b.enquiries ?? []).length} recent enquir{(b.enquiries ?? []).length === 1 ? 'y' : 'ies'}
          </P>
          <View style={{ height: space.sm }} />
          {b.billing?.can_pay ? <Button title="Add a card" icon="card-outline" busy={busy === `pay-${b.id}`} onPress={() => billing(b, 'pay')} /> : null}
          {b.billing?.can_manage ? <Button title={b.billing.card ? 'Manage payment' : 'Invoices'} kind="outline" busy={busy === `billing-${b.id}`} onPress={() => billing(b, 'billing')} /> : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button style={{ flex: 1 }} title="Edit details" kind="outline" onPress={() => router.push({ pathname: '/business/[id]', params: { id: String(b.id) } })} />
            {(b.enquiries ?? []).length ? <Button style={{ flex: 1 }} title="Enquiries" kind="outline" onPress={() => router.push({ pathname: '/(tabs)/messages', params: { f: 'enquiries' } })} /> : null}
          </View>
          {b.url ? <Button title="View public listing" kind="plain" onPress={() => router.push({ pathname: '/directory/[id]', params: { id: String(b.id) } })} /> : null}
        </Card>
      ))}
      {claims.map((c: any, i: number) => (
        <Notice key={i} kind="info" text={`Your claim for ${c.name ?? c.business ?? 'a business'} is being checked.`} />
      ))}

      <H2 style={{ marginTop: space.md }}>{mine.length ? 'List another business' : 'List your business on Reggie'}</H2>
      <P muted style={{ marginBottom: space.md }}>
        Mechanics, tyres, detailers, towing, auto electricians and more. Get found by local drivers, take quote requests, and add to your customers' logbooks.
      </P>
      {loading ? <Loading /> : <OfferCard offer={offer} cycle="monthly" />}
      {signedIn ? (
        <Button title="List my business" icon="add-circle" onPress={() => router.push('/business/apply')} />
      ) : (
        <SignInPrompt icon="storefront-outline" title="Sign in to list your business" text="Your listing is linked to your Reggie account so you can manage it from the app." />
      )}
      <P muted style={{ marginTop: space.md, fontSize: 13 }}>Already in the directory? Find your business in Services and tap "Claim this business".</P>
    </Screen>
  );
}
