import { router, Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { OfferCard } from '../../components/OfferCard';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Badge, Button, Card, H2, Loading, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { money, niceDate } from '../../lib/helpers';
import { manageSubscription, restore, storeName, storePrice, subscribe, type StoreInfo } from '../../lib/store';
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

  // Prices as the store shows them (they can differ a little from the website's).
  const [prices, setPrices] = useState<Record<string, string>>({});
  const wanted = mine.map((b) => String(b.iap?.product_id ?? '')).filter(Boolean).join(',');
  useEffect(() => {
    let live = true;
    (async () => {
      const out: Record<string, string> = {};
      for (const id of wanted.split(',').filter(Boolean)) out[id] = await storePrice(id);
      if (live) setPrices(out);
    })();
    return () => {
      live = false;
    };
  }, [wanted]);

  const run = async (key: string, fn: () => Promise<string | null>) => {
    setBusy(key);
    setMsg(null);
    try {
      const text = await fn();
      if (text) setMsg({ kind: 'ok', text });
      refreshMe();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const buy = (b: any) =>
    run(`buy-${b.id}`, async () => {
      const r = await subscribe(b.id, b.iap as StoreInfo);
      return r ? String(r.message ?? 'Thanks! Your listing is paid.') : null;
    });

  const doRestore = (b: any) =>
    run(`restore-${b.id}`, async () => {
      const n = await restore(b.id, b.iap as StoreInfo);
      return n ? 'Your subscription has been restored.' : `No subscription for this business was found in ${storeName}.`;
    });

  const thisStore = Platform.OS === 'ios' ? 'apple' : 'google';
  const period = (b: any) => (b.cycle === 'annual' ? 'a year' : 'a month');

  const payLine = (b: any) => {
    const g: StoreInfo = b.iap ?? {};
    if (b.plan === 'gifted' && b.free_life) return 'Free for life: nothing to pay, ever, while you keep your account';
    if (b.plan === 'gifted') return b.gift_until ? `Free listing until ${niceDate(b.gift_until)}` : 'Free listing';
    if (b.plan !== 'paid') return '';
    if (g.store) {
      const where = g.store === 'apple' ? 'the App Store' : 'Google Play';
      if (g.cancels_on) return `Paid through ${where}. Renewal is off, so your listing stays live until ${niceDate(g.cancels_on)}.`;
      return `Paid through ${where}${b.paid_until ? `. Renews ${niceDate(b.paid_until)}` : ''}.`;
    }
    if (g.by_card || b.billing?.card) return `Paid by card${b.paid_until ? `. Next payment ${niceDate(b.paid_until)}` : ''}.`;
    if (b.trial_until) {
      if (g.subscribe_from) return `Free until ${niceDate(b.trial_until)}. You can subscribe here from ${niceDate(g.subscribe_from)}.`;
      return `Free until ${niceDate(b.trial_until)}. Subscribe to keep your listing live after that.`;
    }
    if (b.paid_until) return `Paid until ${niceDate(b.paid_until)}.`;
    if (b.pay_due) return `Payment due by ${niceDate(b.pay_due)}.`;
    return '';
  };

  const priceText = (b: any) => {
    const store = prices[String(b.iap?.product_id ?? '')];
    if (store) return `${store} ${period(b)}, locked in`;
    return b.price ? `${money(b.cycle === 'annual' ? b.year_price : b.price)} ${period(b)}, locked in` : '';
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
          {b.plan === 'paid' && priceText(b) ? <P muted>{priceText(b)}</P> : null}
          {payLine(b) ? <P style={{ marginTop: 4 }}>{payLine(b)}</P> : null}
          <P muted style={{ marginTop: 4 }}>
            {b.reviews ? `★ ${Number(b.rating).toFixed(1)} (${b.reviews}) · ` : ''}
            {b.saves ? `${b.saves} saves · ` : ''}
            {(b.enquiries ?? []).length} recent enquir{(b.enquiries ?? []).length === 1 ? 'y' : 'ies'}
          </P>
          <View style={{ height: space.sm }} />
          {b.iap?.can_subscribe ? (
            <>
              <Button
                title={prices[String(b.iap.product_id)] ? `Subscribe: ${prices[String(b.iap.product_id)]} ${period(b)}` : 'Subscribe'}
                icon={Platform.OS === 'ios' ? 'logo-apple' : 'logo-google-playstore'}
                busy={busy === `buy-${b.id}`}
                onPress={() => buy(b)}
              />
              <P muted style={{ fontSize: 12, marginBottom: space.sm }}>
                {`Paid through ${storeName}. Renews automatically ${b.cycle === 'annual' ? 'every year' : 'every month'} until you cancel, which you can do any time in your ${storeName} subscriptions.`}
              </P>
              <Button title="Restore purchase" kind="plain" busy={busy === `restore-${b.id}`} onPress={() => doRestore(b)} />
            </>
          ) : null}
          {b.iap?.store === thisStore ? (
            <Button title="Manage subscription" kind="outline" icon="settings-outline" onPress={() => manageSubscription(b.iap as StoreInfo)} />
          ) : null}
          {b.iap?.store && b.iap.store !== thisStore ? (
            <P muted style={{ fontSize: 13, marginBottom: space.sm }}>{`To change this subscription, use the ${b.iap.store === 'apple' ? 'iPhone' : 'Android phone'} you bought it on.`}</P>
          ) : null}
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

      <H2 style={{ marginTop: space.md }}>{mine.length ? 'List another business' : 'List your business on Reggie Alerts'}</H2>
      <P muted style={{ marginBottom: space.md }}>
        Mechanics, tyres, detailers, towing, auto electricians and more. Get found by local drivers, take quote requests, and add to your customers' logbooks.
      </P>
      {loading ? <Loading /> : <OfferCard offer={offer} cycle="monthly" />}
      {signedIn ? (
        <Button title="List my business" icon="add-circle" onPress={() => router.push('/business/apply')} />
      ) : (
        <SignInPrompt icon="storefront-outline" title="Sign in to list your business" text="Your listing is linked to your Reggie Alerts account so you can manage it from the app." />
      )}
      <P muted style={{ marginTop: space.md, fontSize: 13 }}>Already in the directory? Find your business in Services and tap "Claim this business".</P>
    </Screen>
  );
}
