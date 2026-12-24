import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { SignInPrompt } from '../components/SignInPrompt';
import { Btn, Card, Empty, ErrorBox, Icon, Loading, Note, Screen, Section, Tag } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { C, F, S } from '../lib/theme';
import { useLoad } from '../lib/useLoad';

type Booking = {
  id: number;
  provider: number;
  business: string;
  logo: string;
  thread: number;
  starts: string;
  when: string;
  service: string;
  vehicle: string;
  price_text: string;
  covers: string;
  status: 'requested' | 'confirmed' | 'declined' | 'cancelled' | string;
  remind: number[];
  address: string;
};
type Res = { bookings: Booking[]; options: Record<string, string> };
type Due = { title: string; vehicle: string; when: string };

/** Booking times come as site time 'Y-m-d H:i:s'. */
const ts = (s: string) => new Date(String(s).replace(' ', 'T')).getTime();

const STATUS: Record<string, { label: string; kind: 'red' | 'black' | 'line' }> = {
  requested: { label: 'WAITING FOR THE BUSINESS', kind: 'line' },
  confirmed: { label: 'BOOKED', kind: 'red' },
  declined: { label: 'PICK ANOTHER TIME', kind: 'line' },
  cancelled: { label: 'CANCELLED', kind: 'line' },
};

export default function MyBookings() {
  const { user } = useSession();
  const { data, error, loading, refreshing, reload, pull } = useLoad<Res | null>(() => (user ? api.get<Res>('me/bookings') : Promise.resolve(null)), [user?.username]);
  const due = useLoad<{ upcoming: Due[] } | null>(() => (user ? api.get('me/calendar') : Promise.resolve(null)), [user?.username]);
  useFocusEffect(
    useCallback(() => {
      if (user) reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.username]),
  );

  if (!user)
    return (
      <Screen back title="My bookings">
        <SignInPrompt icon="calendar" title="Your bookings" body="Sign in to see bookings you've made with businesses, and set reminders." next="/bookings" />
      </Screen>
    );

  const list = data?.bookings ?? [];
  const now = Date.now();
  const coming = list.filter((b) => b.status !== 'cancelled' && ts(b.starts) >= now - 3600000);
  const past = list.filter((b) => !coming.includes(b));

  return (
    <Screen back title="My bookings" refreshing={refreshing} onRefresh={pull}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !list.length ? <Empty icon="calendar" title="No bookings yet" body="Ask a business for a quote from Services. When you accept a quote and pick a time, the booking shows here." action={<Btn kind="line" icon="tool" label="Find a business" onPress={() => router.navigate('/services')} />} /> : null}
      {coming.length ? (
        <Section title="Coming up">
          {coming.map((b) => (
            <BookingRow key={b.id} b={b} options={data!.options} onChange={reload} />
          ))}
        </Section>
      ) : null}
      {due.data?.upcoming?.length ? (
        <Section title="Car reminders">
          {due.data.upcoming.slice(0, 5).map((r, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md }}>
              <Icon name="bell" color={C.red} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: C.text }}>{r.title}</Text>
                <Text style={{ fontSize: F.small, color: C.sub }}>{[r.vehicle, r.when].filter(Boolean).join(' · ')}</Text>
              </View>
            </View>
          ))}
        </Section>
      ) : null}
      {past.length ? (
        <Section title="Earlier">
          {past.map((b) => (
            <BookingRow key={b.id} b={b} options={data!.options} onChange={reload} />
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}

function BookingRow({ b, options, onChange }: { b: Booking; options: Record<string, string>; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const st = STATUS[b.status] ?? { label: b.status.toUpperCase(), kind: 'line' as const };
  const future = ts(b.starts) > Date.now();

  const toggle = async (min: number) => {
    const next = b.remind.includes(min) ? b.remind.filter((m) => m !== min) : [...b.remind, min];
    setBusy('r' + min);
    try {
      await api.post(`me/booking/${b.id}/reminders`, { remind: next });
      onChange();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const cancel = () =>
    Alert.alert('Cancel this booking?', `${b.business} will be told, and the time is freed up for someone else.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: async () => {
          setBusy('cancel');
          try {
            await api.post(`me/booking/${b.id}/cancel`);
            onChange();
          } catch (e) {
            Alert.alert('Sorry', errorText(e));
          } finally {
            setBusy('');
          }
        },
      },
    ]);

  return (
    <Card style={b.status === 'confirmed' && future ? { borderColor: C.red } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Tag label={st.label} kind={st.kind} />
      </View>
      <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>{b.when}</Text>
      <Text style={{ fontWeight: '800', color: C.text }}>{b.business}</Text>
      <Text style={{ fontSize: F.small, color: C.sub }}>{[b.service, b.vehicle, b.price_text].filter(Boolean).join(' · ')}</Text>
      {b.address && b.status === 'confirmed' ? <Text style={{ fontSize: F.small, color: C.text }}>{b.address}</Text> : null}
      {b.status === 'declined' ? <Text style={{ fontSize: F.small, color: C.text }}>That time didn't suit the business. Open the chat to pick another one.</Text> : null}
      <View style={{ flexDirection: 'row', gap: S.sm, flexWrap: 'wrap' }}>
        <Btn small kind="line" icon="message-square" label="Open chat" onPress={() => router.push({ pathname: '/messages/biz/[id]', params: { id: String(b.thread) } })} />
        {b.status === 'confirmed' && future ? <Btn small kind={open ? 'black' : 'line'} icon="bell" label={b.remind.length ? `Reminders (${b.remind.length})` : 'Remind me'} onPress={() => setOpen(!open)} /> : null}
      </View>
      {open ? (
        <View style={{ gap: 6 }}>
          {Object.entries(options).map(([min, label]) => {
            const on = b.remind.includes(Number(min));
            return (
              <Pressable key={min} accessibilityRole="checkbox" accessibilityState={{ checked: on, busy: busy === 'r' + min }} onPress={() => toggle(Number(min))} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 44, paddingHorizontal: S.sm, backgroundColor: pressed ? C.hover : C.page })}>
                <View style={{ width: 22, height: 22, borderWidth: 2, borderColor: on ? C.red : C.field, backgroundColor: on ? C.red : C.white, alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={14} color={C.white} /> : null}</View>
                <Text style={{ color: C.text, fontWeight: '700' }}>{label}</Text>
              </Pressable>
            );
          })}
          <Note>Reminders come as phone notifications and emails.</Note>
        </View>
      ) : null}
      {future && (b.status === 'confirmed' || b.status === 'requested') ? <Btn kind="ghost" label="Cancel booking" busy={busy === 'cancel'} onPress={cancel} /> : null}
    </Card>
  );
}
