import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback } from 'react';
import { Alert, Text, View } from 'react-native';
import { BookingCard } from '../../../components/BizBookingCard';
import { Bubble, Composer, SystemLine } from '../../../components/Chat';
import { Btn, Card, ErrorBox, Loading, Screen, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { BOOKING_STATUS, type BizBooking, type BizThread } from '../../../lib/biz';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Msg = {
  id: number;
  sender: 'member' | 'business' | 'system';
  kind: 'text' | 'request' | 'quote' | 'booking' | 'system';
  body: string;
  when: string;
  service?: string;
  vehicle?: string;
  pref?: string;
  price_text?: string;
  covers?: string;
  note?: string;
  slots?: { id: number; label: string; free: boolean }[];
  answer?: string;
  booking?: BizBooking | number;
};
type Res = { thread: BizThread & { past_jobs: number }; messages: Msg[] };

export default function BizThreadScreen() {
  const { id, p } = useLocalSearchParams<{ id: string; p: string }>();
  const { data, error, loading, reload } = useLoad(() => api.get<Res>(`bizdash/thread/${id}`), [id]);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const send = async (text: string) => {
    try {
      await api.post(`bizdash/thread/${id}/reply`, { text });
      await reload();
    } catch (e) {
      Alert.alert('Not sent', errorText(e));
      throw e;
    }
  };

  const t = data?.thread;
  const booking = t?.booking && typeof t.booking === 'object' ? t.booking : null;
  return (
    <Screen title={t?.customer || 'Customer'} back footer={data ? <Composer onSend={send} placeholder="Write a reply" /> : undefined}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && t ? (
        <>
          <Card>
            <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>{t.customer}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>{[t.service, t.vehicle].filter(Boolean).join(' · ')}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>{t.past_jobs ? `${t.past_jobs} past job${t.past_jobs === 1 ? '' : 's'} with you` : 'New customer'}</Text>
            <Btn icon="file-text" label="Send a quote" onPress={() => router.push({ pathname: '/biz/quote', params: { thread: String(t.id), p: p || String(t.provider) } })} style={{ marginTop: S.sm }} />
          </Card>
          {booking && booking.status === 'requested' ? <BookingCard b={booking} onChange={reload} /> : null}
          <View style={{ gap: S.md }}>
            {data.messages.map((m) => (
              <MsgView key={m.id} m={m} />
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function MsgView({ m }: { m: Msg }) {
  if (m.kind === 'system') return <SystemLine text={m.body} />;
  if (m.kind === 'text') return <Bubble mine={m.sender === 'business'} body={m.body} meta={m.when} />;
  if (m.kind === 'request')
    return (
      <Card style={{ alignSelf: 'flex-start', maxWidth: '92%', borderColor: C.black }}>
        <Tag label="QUOTE REQUEST" kind="black" />
        {m.service ? <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{m.service}</Text> : null}
        {m.vehicle ? <Text style={{ fontSize: F.small, color: C.sub }}>{m.vehicle}</Text> : null}
        {m.pref ? <Text style={{ fontSize: F.small, color: C.sub }}>Best time: {m.pref}</Text> : null}
        {m.body ? <Text style={{ fontSize: F.body, color: C.text }}>{m.body}</Text> : null}
        <Text style={{ fontSize: 11, color: C.faint }}>{m.when}</Text>
      </Card>
    );
  if (m.kind === 'quote')
    return (
      <Card style={{ alignSelf: 'flex-end', maxWidth: '92%', borderColor: C.red }}>
        <Tag label={m.answer === 'accepted' ? 'QUOTE ACCEPTED' : m.answer === 'declined' ? 'QUOTE DECLINED' : 'YOUR QUOTE'} kind="red" />
        <Text style={{ fontSize: 26, fontWeight: '900', color: C.text }}>{m.price_text}</Text>
        {m.covers ? <Text style={{ fontSize: F.small, color: C.text }}>Covers: {m.covers}</Text> : null}
        {m.note ? <Text style={{ fontSize: F.small, color: C.text }}>{m.note}</Text> : null}
        {m.slots?.length ? <Text style={{ fontSize: F.small, color: C.sub }}>Times offered: {m.slots.map((s) => s.label).join(', ')}</Text> : null}
        <Text style={{ fontSize: 11, color: C.faint }}>{m.when}</Text>
      </Card>
    );
  if (m.kind === 'booking' && typeof m.booking === 'object' && m.booking) {
    const b = m.booking;
    return (
      <Card style={{ borderColor: b.status === 'confirmed' ? C.black : C.line }}>
        <Tag label={BOOKING_STATUS[b.status] || b.status.toUpperCase()} kind={b.status === 'confirmed' ? 'black' : 'line'} />
        <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{b.when}</Text>
        <Text style={{ fontSize: F.small, color: C.sub }}>{[b.service, b.vehicle, b.price_text].filter(Boolean).join(' · ')}</Text>
      </Card>
    );
  }
  return m.body ? <Bubble mine={m.sender === 'business'} body={m.body} meta={m.when} /> : null;
}
