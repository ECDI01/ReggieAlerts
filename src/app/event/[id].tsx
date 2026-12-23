import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, Text, View } from 'react-native';
import { Stepper } from '../../components/Stepper';
import { Btn, Card, ErrorBox, FormError, H1, Icon, Loading, P, Screen, Section, Select, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { openCheckout } from '../../lib/checkout';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import type { EventFull } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

const REMIND = [
  { value: 'day', label: 'The day before' },
  { value: 'morning', label: 'The morning of' },
  { value: '2h', label: '2 hours before' },
  { value: 'none', label: 'No reminder' },
];

export default function EventPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const { data: e, error, loading, refreshing, reload, pull } = useLoad<EventFull>(() => api.get(`groups/event/${id}`), [id, user?.username]);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [qty, setQty] = useState<Record<number, number>>({});

  const signIn = () => router.push({ pathname: '/sign-in', params: { next: `/event/${id}` } });
  if (loading && !e) return <Screen back title="Event"><Loading /></Screen>;
  if (error || !e) return <Screen back title="Event"><ErrorBox message={error || 'Event not found.'} onRetry={reload} /></Screen>;

  const rsvp = async (status: string, remind = e.remind) => {
    if (!user) return signIn();
    setBusy(status || 'none');
    setErr('');
    try {
      await api.post(`groups/event/${e.id}/rsvp`, { status: status || 'none', remind });
      await reload();
    } catch (x) {
      setErr(errorText(x));
    } finally {
      setBusy('');
    }
  };

  const picked = Object.entries(qty).filter(([, n]) => n > 0);
  const total = picked.reduce((sum, [tid, n]) => sum + n * (e.tickets.find((t) => t.id === Number(tid))?.cents ?? 0), 0);
  const buy = async () => {
    if (!user) return signIn();
    setBusy('buy');
    setErr('');
    try {
      const r = await api.post<{ checkout_url?: string; message?: string }>(`groups/event/${e.id}/buy`, { items: Object.fromEntries(picked) });
      if (r.checkout_url) {
        await openCheckout(r.checkout_url);
        setQty({});
        await reload();
      } else if (r.message) {
        Alert.alert('Tickets', r.message);
        await reload();
      }
    } catch (x) {
      setErr(errorText(x));
    } finally {
      setBusy('');
    }
  };

  const report = () =>
    Alert.alert('Report this event?', 'The group admins and Reggie will take a look.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report',
        style: 'destructive',
        onPress: async () => {
          try {
            const r = await api.post<{ message: string }>('groups/report', { kind: 'event', id: e.id, reason: 'Reported from the app' });
            Alert.alert('Thanks', r.message);
          } catch (x) {
            Alert.alert('Sorry', errorText(x));
          }
        },
      },
    ]);

  const ticketed = e.entry === 'ticketed';

  return (
    <Screen back title="Event" refreshing={refreshing} onRefresh={pull} pad={false}>
      {e.image_full || e.image ? <Image source={{ uri: e.image_full || e.image }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} /> : null}
      <View style={{ padding: S.lg, gap: S.lg }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {e.status === 'cancelled' ? <Tag label="CANCELLED" kind="red" /> : null}
            <Tag label={ticketed ? 'TICKETED' : 'FREE ENTRY'} kind={ticketed ? 'black' : 'line'} />
            {(e.tags || []).slice(0, 3).map((t) => (
              <Tag key={t} label={t.toUpperCase()} />
            ))}
          </View>
          <H1>{e.title}</H1>
          <Pressable onPress={() => router.push({ pathname: '/group/[slug]', params: { slug: e.group.slug } })} accessibilityRole="link">
            <Text style={{ fontSize: F.body, color: C.red, fontWeight: '800' }}>{e.group.name}</Text>
          </Pressable>
        </View>

        <Card>
          <Row icon="calendar" title={e.date} sub={e.time} />
          <Row icon="map-pin" title={e.place || e.town} sub={e.address_hidden ? 'Exact address shown to people who are going' : [e.address, e.town, e.state].filter(Boolean).join(', ')} />
          {e.maps && !e.address_hidden ? <Btn small kind="line" icon="navigation" label="Open in maps" onPress={() => Linking.openURL(e.maps)} style={{ alignSelf: 'flex-start' }} /> : null}
          <Row icon="users" title={`${e.going} going${e.maybe ? ` · ${e.maybe} maybe` : ''}`} />
        </Card>

        {e.status !== 'cancelled' ? (
          <Section title="Are you going?">
            {ticketed && e.me !== 'going' ? <P sub>For ticketed events you're marked as going once you have a ticket. You can still say maybe.</P> : null}
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              {!ticketed || e.me === 'going' ? <Btn label={e.me === 'going' ? "I'm going ✓" : "I'm going"} kind={e.me === 'going' ? 'red' : 'line'} busy={busy === 'going'} onPress={() => rsvp(e.me === 'going' ? '' : 'going')} style={{ flex: 1 }} /> : null}
              <Btn label={e.me === 'maybe' ? 'Maybe ✓' : 'Maybe'} kind={e.me === 'maybe' ? 'black' : 'line'} busy={busy === 'maybe'} onPress={() => rsvp(e.me === 'maybe' ? '' : 'maybe')} style={{ flex: 1 }} />
            </View>
            {e.me ? <Select label="Remind me" value={e.remind || 'day'} options={REMIND} onChange={(v) => rsvp(e.me, v)} /> : null}
          </Section>
        ) : null}
        <FormError message={err} />

        {ticketed && e.tickets?.length ? (
          <Section title="Tickets">
            {e.tickets.map((t) => (
              <Card key={t.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: F.body, fontWeight: '900', color: C.text }}>{t.name}</Text>
                    <Text style={{ fontSize: F.small, color: C.sub }}>
                      {t.price}
                      {t.left <= 0 ? ' · Sold out' : t.left < 20 ? ` · ${t.left} left` : ''}
                    </Text>
                    {t.note ? <Text style={{ fontSize: F.small, color: C.sub }}>{t.note}</Text> : null}
                  </View>
                  {t.left > 0 && e.can_buy !== false ? <Stepper n={qty[t.id] || 0} max={Math.min(10, t.left)} onChange={(n) => setQty({ ...qty, [t.id]: n })} /> : null}
                </View>
              </Card>
            ))}
            {picked.length ? <Btn icon="credit-card" label={`Buy tickets · $${(total / 100).toFixed(2)}`} busy={busy === 'buy'} onPress={buy} /> : null}
            <P sub>You pay on a secure Stripe page. Reggie never sees your card number.</P>
          </Section>
        ) : null}

        {e.orders?.length ? (
          <Section title="Your tickets">
            {e.orders.map((o) => (
              <Card key={o.id}>
                <Text style={{ fontSize: F.small, color: C.sub }}>Show this code at the gate</Text>
                <Text style={{ fontSize: 28, fontWeight: '900', letterSpacing: 3, color: C.text }}>{o.code}</Text>
                <Text style={{ fontSize: F.small, color: C.sub }}>
                  {o.items} · {o.amount}
                  {o.checked ? ' · Checked in' : ''}
                </Text>
              </Card>
            ))}
          </Section>
        ) : null}

        {e.about ? (
          <Section title="About">
            <P>{e.about}</P>
          </Section>
        ) : null}
        {e.schedule?.length ? (
          <Section title="Schedule">
            {e.schedule.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: S.md }}>
                <Text style={{ width: 70, fontWeight: '900', color: C.red }}>{s.time}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: C.text }}>{s.title}</Text>
                  {s.detail ? <Text style={{ color: C.sub, fontSize: F.small }}>{s.detail}</Text> : null}
                </View>
              </View>
            ))}
          </Section>
        ) : null}
        {e.bring?.length ? <List title="What to bring" items={e.bring} /> : null}
        {e.rules?.length ? <List title="Rules" items={e.rules} /> : null}
        <Btn kind="ghost" icon="flag" label="Report this event" onPress={report} />
      </View>
    </Screen>
  );
}

function Row({ icon, title, sub }: { icon: any; title: string; sub?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
      <Icon name={icon} color={C.red} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: F.body, fontWeight: '800', color: C.text }}>{title}</Text>
        {sub ? <Text style={{ fontSize: F.small, color: C.sub }}>{sub}</Text> : null}
      </View>
    </View>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <Section title={title}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ width: 6, height: 6, backgroundColor: C.red, marginTop: 8 }} />
          <Text style={{ flex: 1, fontSize: F.body, color: C.text }}>{t}</Text>
        </View>
      ))}
    </Section>
  );
}
