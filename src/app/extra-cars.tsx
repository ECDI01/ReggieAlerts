import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SignInPrompt } from '../components/SignInPrompt';
import { Btn, Card, Icon, Loading, Note, Screen, Section } from '../components/ui';
import { errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { buyCars, manageCars, restoreCars, storeName, storePrices } from '../lib/store';
import { C, F, S } from '../lib/theme';

export default function ExtraCars() {
  const { user, me, refreshMe } = useSession();
  const m = me?.membership;
  const info = m?.iap ?? null;
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [pick, setPick] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (user) refreshMe().catch(() => {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.username]),
  );
  const ids = (info?.products ?? []).map((p) => p.id).join(',');
  useEffect(() => {
    if (Platform.OS === 'web' || !ids) return;
    storePrices(ids.split(',')).then(setPrices);
  }, [ids]);
  useEffect(() => {
    if (!pick && info?.products?.length) setPick(info.product || info.products[0].id);
  }, [info, pick]);

  if (!user)
    return (
      <Screen back title="Extra cars">
        <SignInPrompt icon="truck" title="Add more cars" body="Sign in to add more cars to your garage." next="/extra-cars" />
      </Screen>
    );
  if (!m) return <Screen back title="Extra cars"><Loading /></Screen>;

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
  const thisStore = Platform.OS === 'ios' ? 'apple' : 'google';
  const chosen = info?.products?.find((p) => p.id === pick);

  return (
    <Screen back title="Extra cars">
      <Card>
        <Text style={{ fontSize: F.small, color: C.sub }}>Your garage</Text>
        <Text style={{ fontSize: 30, fontWeight: '900', color: C.text }}>
          {m.used} of {m.allowance} cars
        </Text>
        <Text style={{ fontSize: F.small, color: C.text }}>
          {m.free} free{m.extra ? ` + ${m.extra} added by the Reggie team` : ''}
          {m.store_extra ? ` + ${m.store_extra} you pay for` : ''}
        </Text>
      </Card>
      {msg ? <Note title={msg.ok ? 'Done' : 'Sorry'}>{msg.text}</Note> : null}

      {!info?.enabled ? (
        <Note title="Coming soon">Buying extra cars in the app isn't switched on yet. Each extra car will be {typeof m.next_price === 'number' ? `$${m.next_price.toFixed(2)}` : m.next_price} a year. Need one now? Contact us.</Note>
      ) : info.store && info.store !== thisStore ? (
        <Note>You pay for {info.n} extra car{info.n === 1 ? '' : 's'} on {info.store === 'apple' ? 'an iPhone' : 'an Android phone'}. To change it, use the phone you bought it on.</Note>
      ) : (
        <>
          {info.n ? (
            <Card>
              <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>
                You pay for {info.n} extra car{info.n === 1 ? '' : 's'}
              </Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>{info.renews ? `Renews ${info.until}.` : `Renewal is off. Your extra cars stay until ${info.until}.`}</Text>
              <Btn kind="line" icon="settings" label="Manage subscription" onPress={() => manageCars(info)} />
            </Card>
          ) : null}
          <Section title={info.n ? 'Change how many' : 'How many extra cars?'}>
            {(info.products ?? []).map((p) => {
              const on = pick === p.id;
              const current = info.product === p.id;
              return (
                <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPick(p.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 56, paddingHorizontal: S.md, borderWidth: 2, borderColor: on ? C.red : C.line, backgroundColor: pressed ? C.hover : C.white })}>
                  <View style={{ width: 22, height: 22, borderWidth: 2, borderColor: on ? C.red : C.field, alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 10, height: 10, backgroundColor: C.red }} /> : null}</View>
                  <Text style={{ flex: 1, fontWeight: '800', color: C.text }}>
                    {p.n} extra car{p.n === 1 ? '' : 's'}
                    {current ? ' (now)' : ''}
                  </Text>
                  <Text style={{ fontWeight: '800', color: C.text }}>{prices[p.id] ? `${prices[p.id]} a year` : p.price}</Text>
                </Pressable>
              );
            })}
          </Section>
          {chosen && chosen.id !== info.product ? (
            <Btn icon="credit-card" label={`${info.n ? 'Switch to' : 'Get'} ${chosen.n} extra car${chosen.n === 1 ? '' : 's'}`} busy={busy === 'buy'} onPress={() => run('buy', async () => {
              const r = await buyCars(info, chosen.id);
              return r ? r.message : null;
            })} />
          ) : null}
          <Text style={{ fontSize: 12, color: C.sub }}>Paid through {storeName}. Renews every year until you cancel, which you can do any time in your {storeName} subscriptions.</Text>
          <Btn kind="ghost" label="Restore purchase" busy={busy === 'restore'} onPress={() => run('restore', async () => ((await restoreCars()) ? 'Your extra cars have been restored.' : `No extra-car subscription was found in ${storeName}.`))} />
        </>
      )}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Icon name="info" size={16} color={C.sub} />
        <Text style={{ flex: 1, fontSize: F.small, color: C.sub }}>If you stop paying, your cars stay in your garage, but you can't add more until you're back under your limit.</Text>
      </View>
    </Screen>
  );
}
