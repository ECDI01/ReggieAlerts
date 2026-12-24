import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Btn, Card, Empty, Loading, Note, Screen, Tag } from '../../components/ui';
import { errorText } from '../../lib/api';
import { useSession } from '../../lib/session';
import { manageSubscription, restore, storeName, storePrice, subscribe, type StoreInfo } from '../../lib/store';
import { C, F, S } from '../../lib/theme';

type MyBiz = {
  id: number;
  name: string;
  status: string;
  plan: string;
  cycle: string;
  price: number;
  year_price: number;
  free_life?: boolean;
  gift_until?: number | string;
  trial_until?: number | string;
  paid_until?: number | string;
  pay_due?: number | string;
  lapsed?: boolean;
  billing?: { card?: boolean };
  iap?: StoreInfo;
};

const niceDate = (v?: number | string) => {
  if (!v) return '';
  const d = typeof v === 'number' || /^\d+$/.test(String(v)) ? new Date(Number(v) * 1000) : new Date(String(v).replace(' ', 'T'));
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
};
const money = (n: number) => `$${n % 1 ? n.toFixed(2) : n}`;

export default function Subscription() {
  const { me, refreshMe } = useSession();
  const mine: MyBiz[] = ((me as any)?.my_biz?.items ?? []) as MyBiz[];
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshMe().catch(() => {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const wanted = mine.map((b) => b.iap?.product_id ?? '').filter(Boolean).join(',');
  useEffect(() => {
    if (Platform.OS === 'web' || !wanted) return;
    (async () => {
      const out: Record<string, string> = {};
      for (const id of wanted.split(',')) out[id] = await storePrice(id);
      setPrices(out);
    })();
  }, [wanted]);

  const run = async (key: string, fn: () => Promise<string | null>) => {
    setBusy(key);
    setMsg(null);
    try {
      const text = await fn();
      if (text) setMsg({ ok: true, text });
      await refreshMe();
    } catch (e) {
      setMsg({ ok: false, text: errorText(e) });
    } finally {
      setBusy('');
    }
  };
  const buy = (b: MyBiz) =>
    run(`buy-${b.id}`, async () => {
      const r = await subscribe(b.id, b.iap as StoreInfo);
      return r ? r.message || 'Thanks! Your subscription is active.' : null;
    });
  const doRestore = (b: MyBiz) =>
    run(`restore-${b.id}`, async () => {
      const n = await restore(b.id, b.iap as StoreInfo);
      return n ? 'Your subscription has been restored.' : `No subscription for this business was found in ${storeName}.`;
    });

  const thisStore = Platform.OS === 'ios' ? 'apple' : 'google';
  const period = (b: MyBiz) => (b.cycle === 'annual' ? 'a year' : 'a month');
  const payLine = (b: MyBiz) => {
    const g: StoreInfo = b.iap ?? {};
    if (b.plan === 'gifted' && b.free_life) return 'Free for life: nothing to pay, ever, while you keep your account.';
    if (b.plan === 'gifted') return b.gift_until ? `Free listing until ${niceDate(b.gift_until)}.` : 'Free listing.';
    if (b.plan !== 'paid') return '';
    if (g.store) {
      const where = g.store === 'apple' ? 'the App Store' : 'Google Play';
      if (g.cancels_on) return `Paid through ${where}. Renewal is off, so your listing stays live until ${niceDate(g.cancels_on)}.`;
      return `Paid through ${where}${b.paid_until ? `. Renews ${niceDate(b.paid_until)}` : ''}.`;
    }
    if (g.by_card || b.billing?.card) return `Paid by card on the website${b.paid_until ? `. Next payment ${niceDate(b.paid_until)}` : ''}.`;
    if (b.trial_until) return g.subscribe_from ? `Free until ${niceDate(b.trial_until)}. You can subscribe here from ${niceDate(g.subscribe_from)}.` : `Free until ${niceDate(b.trial_until)}. Subscribe to keep your listing live after that.`;
    if (b.paid_until) return `Paid until ${niceDate(b.paid_until)}.`;
    if (b.pay_due) return `Payment due by ${niceDate(b.pay_due)}.`;
    return '';
  };
  const priceText = (b: MyBiz) => {
    const store = prices[String(b.iap?.product_id ?? '')];
    if (store) return `${store} ${period(b)}, locked in`;
    return b.price ? `${money(b.cycle === 'annual' ? b.year_price : b.price)} ${period(b)}, locked in` : '';
  };

  if (!me) return <Screen back title="Subscription"><Loading /></Screen>;
  return (
    <Screen back title="Listing subscription">
      {msg ? <Note title={msg.ok ? 'Done' : 'Sorry'}>{msg.text}</Note> : null}
      {!mine.length ? <Empty icon="briefcase" title="No business listed" body="List your business first, then manage its subscription here." /> : null}
      {mine.map((b) => (
        <Card key={b.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, fontWeight: '900', fontSize: F.large, color: C.text }}>{b.name}</Text>
            <Tag label={b.status === 'publish' ? 'LIVE' : b.lapsed ? 'PAUSED' : 'WAITING FOR APPROVAL'} kind={b.status === 'publish' ? 'red' : 'line'} />
          </View>
          {b.plan === 'paid' && priceText(b) ? <Text style={{ fontSize: F.small, color: C.sub }}>{priceText(b)}</Text> : null}
          <Text style={{ fontSize: F.body, color: C.text }}>{payLine(b) || 'Nothing to pay right now.'}</Text>
          {b.iap?.can_subscribe ? (
            <View style={{ gap: S.sm }}>
              <Btn icon="credit-card" label={prices[String(b.iap.product_id)] ? `Subscribe: ${prices[String(b.iap.product_id)]} ${period(b)}` : 'Subscribe'} busy={busy === `buy-${b.id}`} onPress={() => buy(b)} />
              <Text style={{ fontSize: 12, color: C.sub }}>
                Paid through {storeName}. Renews automatically {b.cycle === 'annual' ? 'every year' : 'every month'} until you cancel, which you can do any time in your {storeName} subscriptions.
              </Text>
              <Btn kind="ghost" label="Restore purchase" busy={busy === `restore-${b.id}`} onPress={() => doRestore(b)} />
            </View>
          ) : null}
          {b.iap?.store === thisStore ? <Btn kind="line" icon="settings" label="Manage subscription" onPress={() => manageSubscription(b.iap as StoreInfo)} /> : null}
          {b.iap?.store && b.iap.store !== thisStore ? <Text style={{ fontSize: F.small, color: C.sub }}>To change this subscription, use the {b.iap.store === 'apple' ? 'iPhone' : 'Android phone'} you bought it on.</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}
