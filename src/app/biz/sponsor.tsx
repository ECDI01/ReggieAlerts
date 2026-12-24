import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Loading, Note, Screen, Section, Select, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import type { SponsorGroup, Sponsorship, Spot } from '../../lib/biz';
import { openCheckout } from '../../lib/checkout';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

const STATUS: Record<string, string> = { offered: 'WAITING FOR THE GROUP', accepted: 'ACCEPTED: PAY NOW', paid: 'PAID', declined: 'DECLINED', expired: 'EXPIRED', withdrawn: 'WITHDRAWN' };

export default function BizSponsor() {
  const { p } = useLocalSearchParams<{ p: string }>();
  const [tab, setTab] = useState<'find' | 'mine'>('find');
  const groups = useLoad(() => api.get<{ items: SponsorGroup[] }>('bizdash/groups', { provider: p }), [p]);
  const mine = useLoad(() => api.get<{ items: Sponsorship[] }>('bizdash/sponsors', { provider: p }), [p]);
  useFocusEffect(
    useCallback(() => {
      mine.reload();
      groups.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const waiting = (mine.data?.items ?? []).filter((s) => s.status === 'accepted').length;

  return (
    <Screen back title="Sponsor a local group" refreshing={groups.refreshing || mine.refreshing} onRefresh={() => (tab === 'find' ? groups.pull() : mine.pull())}>
      <View style={{ flexDirection: 'row', borderWidth: 2, borderColor: C.black }} accessibilityRole="tablist">
        {(['find', 'mine'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === k ? C.black : C.white }}>
            <Text style={{ fontWeight: '900', color: tab === k ? C.white : C.text }}>
              {k === 'find' ? 'Find a group' : `Your ads${waiting ? ` (${waiting} to pay)` : ''}`}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'find' ? <FindTab q={groups} p={p} /> : <MineTab q={mine} />}
    </Screen>
  );
}

function FindTab({ q, p }: { q: ReturnType<typeof useLoad<{ items: SponsorGroup[] }>>; p: string }) {
  const [why, setWhy] = useState(0);
  if (q.loading && !q.data) return <Loading />;
  if (q.error) return <ErrorBox message={q.error} onRetry={q.reload} />;
  const items = q.data?.items ?? [];
  return (
    <>
      <Note title="How it works">Pick a group and a spot, and send an offer. You only pay once the group accepts, and your ad runs for the days you chose. Paid ads show between the group's posts. The group gets 85% and Reggie keeps 15%.</Note>
      {!items.length ? <Empty icon="users" title="No groups to sponsor yet" body="Groups on Events Plus near you will show here." /> : null}
      {items.map((g) => (
        <Card key={g.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={{ width: 48, height: 48, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {g.logo ? <Image source={{ uri: g.logo }} style={{ width: 48, height: 48 }} /> : <Text style={{ color: C.white, fontWeight: '900', fontSize: 20 }}>{g.name.slice(0, 1)}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{g.name}</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>
                {g.type} · {g.town} {g.state} · {g.active} active of {g.members}
              </Text>
            </View>
            {g.near ? <Tag label="NEAR YOU" kind="red" /> : null}
          </View>
          <SpotRow s={g.spots.std} g={g} p={p} />
          <SpotRow s={g.spots.big} g={g} p={p} />
          <Pressable onPress={() => setWhy(why === g.id ? 0 : g.id)} accessibilityRole="button" accessibilityState={{ expanded: why === g.id }} hitSlop={6} style={{ paddingVertical: 4, alignSelf: 'flex-start' }}>
            <Text style={{ fontSize: F.small, fontWeight: '800', color: C.red }}>Why this price?</Text>
          </Pressable>
          {why === g.id ? (
            <View style={{ backgroundColor: C.page, padding: S.md, gap: 4 }}>
              {g.why.map((w, i) => (
                <Text key={i} style={{ fontSize: F.small, color: C.text }}>
                  {w}
                </Text>
              ))}
              <Text style={{ fontSize: F.small, color: C.sub }}>Featured ads with a large picture cost twice as much. 60 days saves 10%, 90 days saves 15%.</Text>
            </View>
          ) : null}
        </Card>
      ))}
    </>
  );
}

function SpotRow({ s, g, p }: { s: Spot; g: SponsorGroup; p: string }) {
  const from = s.prices?.[0];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, borderTopWidth: 1, borderTopColor: C.line, paddingTop: S.sm }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontWeight: '800', color: C.text }}>
          {s.short} ad {from ? <Text style={{ color: C.sub, fontWeight: '600' }}>· from {from.price}/30 days</Text> : null}
        </Text>
        <Text style={{ fontSize: F.small, color: s.state === 'available' ? C.text : C.sub }}>{s.mine ? 'You have this spot' : s.words}</Text>
      </View>
      {s.can ? (
        <Btn small label={s.state === 'open' ? 'Pre-book' : 'Make offer'} onPress={() => router.push({ pathname: '/biz/offer', params: { p, group: String(g.id), kind: s.kind } })} />
      ) : (
        <Tag label={s.mine ? 'YOURS' : s.state === 'booked' ? 'PRE-BOOKED' : 'TAKEN'} />
      )}
    </View>
  );
}

function MineTab({ q }: { q: ReturnType<typeof useLoad<{ items: Sponsorship[] }>> }) {
  if (q.loading && !q.data) return <Loading />;
  if (q.error) return <ErrorBox message={q.error} onRetry={q.reload} />;
  const items = q.data?.items ?? [];
  if (!items.length) return <Empty icon="users" title="No ads yet" body="Offers you send to groups, and ads you've paid for, show here." />;
  return (
    <>
      {items.map((s) => (
        <AdCard key={s.id} s={s} onChange={q.reload} />
      ))}
    </>
  );
}

function AdCard({ s, onChange }: { s: Sponsorship; onChange: () => void }) {
  const [busy, setBusy] = useState('');
  const [days, setDays] = useState(String(s.renew_prices?.[0]?.days ?? 30));
  const run = async (key: string, path: string, body?: Record<string, unknown>) => {
    setBusy(key);
    try {
      const r = await api.post<{ checkout_url?: string; message?: string }>(path, body);
      if (r.checkout_url) await openCheckout(r.checkout_url);
      else if (r.message) Alert.alert('Sponsorship', r.message);
      onChange();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const confirm = (title: string, body: string, go: () => void) => Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', onPress: go }]);

  return (
    <Card style={s.status === 'accepted' ? { borderColor: C.red } : undefined}>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Tag label={s.running ? 'RUNNING NOW' : STATUS[s.status] || s.status.toUpperCase()} kind={s.status === 'accepted' || s.running ? 'red' : s.status === 'paid' ? 'black' : 'line'} />
        <Tag label={s.kind === 'big' ? 'FEATURED' : 'STANDARD'} />
        {s.renewal ? <Tag label="RENEWAL" /> : null}
      </View>
      <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{s.group?.name ?? 'Group'}</Text>
      {s.image ? <Image source={{ uri: s.image }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} /> : null}
      <Text style={{ fontWeight: '800', color: C.text }}>{s.headline}</Text>
      {s.body ? <Text style={{ fontSize: F.small, color: C.text }}>{s.body}</Text> : null}
      <Text style={{ fontSize: F.small, color: C.sub }}>
        {s.days} days · {s.price} (group gets {s.group_gets})
        {s.starts ? ` · ${s.starts} to ${s.ends}` : ''}
      </Text>
      {s.status === 'paid' ? (
        <Text style={{ fontSize: F.small, color: C.sub }}>
          {s.views} views · {s.clicks} clicks
        </Text>
      ) : null}
      {s.note ? <Text style={{ fontSize: F.small, color: C.text }}>Group's note: {s.note}</Text> : null}
      {s.status === 'accepted' ? (
        <>
          <Text style={{ fontSize: F.small, color: C.red, fontWeight: '800' }}>The group said yes. Pay by {s.pay_by} to keep the spot.</Text>
          <Btn icon="credit-card" label={`Pay ${s.price}`} busy={busy === 'pay'} onPress={() => run('pay', `bizdash/sponsor/${s.id}/pay`)} />
        </>
      ) : null}
      {s.status === 'offered' || s.status === 'accepted' ? (
        <Btn kind="ghost" label="Withdraw offer" busy={busy === 'cancel'} onPress={() => confirm('Withdraw this offer?', 'You haven\'t been charged.', () => run('cancel', `bizdash/sponsor/${s.id}/cancel`))} />
      ) : null}
      {s.renewable && s.renew_prices?.length ? (
        <View style={{ gap: S.sm, borderTopWidth: 1, borderTopColor: C.line, paddingTop: S.sm }}>
          <Text style={{ fontWeight: '800', color: C.text }}>Keep your spot</Text>
          <Select label="Renew for" value={days} options={s.renew_prices.map((x) => ({ value: String(x.days), label: `${x.days} days · ${x.price}${x.save ? ` (save ${x.save})` : ''}` }))} onChange={setDays} />
          <Btn icon="refresh-cw" label="Renew and pay" busy={busy === 'renew'} onPress={() => run('renew', `bizdash/sponsor/${s.id}/renew`, { days: Number(days) })} />
        </View>
      ) : null}
      {s.renewed ? <Text style={{ fontSize: F.small, color: C.sub }}>Renewed. Your next ad starts when this one ends.</Text> : null}
      {!s.renewable && s.renew_from && !s.no_renew ? <Text style={{ fontSize: F.small, color: C.sub }}>You can renew from {s.renew_from}.</Text> : null}
      {s.no_renew ? <Text style={{ fontSize: F.small, color: C.sub }}>You chose not to renew. Other businesses can pre-book this spot.</Text> : null}
      {s.can_norenew && !s.no_renew ? (
        <Btn kind="ghost" label="Don't renew this ad" busy={busy === 'norenew'} onPress={() => confirm('Don\'t renew?', 'Your ad keeps running until it ends, and other businesses can pre-book the spot. Once someone pre-books, you can\'t renew it.', () => run('norenew', `bizdash/sponsor/${s.id}/norenew`))} />
      ) : null}
    </Card>
  );
}
