import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, Text, View } from 'react-native';
import { Bubble, Composer, SystemLine } from '../../../components/Chat';
import { Btn, Card, ErrorBox, Icon, Loading, Screen, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Slot = { id: number; day: string; time: string; label: string; free: boolean; booking: number };
type Booking = { id: number; when: string; service: string; vehicle: string; price_text: string; covers: string; status: string; address?: string };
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
  slots?: Slot[];
  answer?: string;
  estimate?: string;
  booking?: Booking | number;
};
type Res = { thread: { business: string; logo: string; tag: string; service: string; vehicle: string }; messages: Msg[]; listing: string };

const STATUS: Record<string, string> = { requested: 'WAITING FOR THE BUSINESS TO CONFIRM', confirmed: 'BOOKED', declined: 'DECLINED', cancelled: 'CANCELLED' };

export default function BizChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useLoad(() => api.get<Res>(`me/biz/thread/${id}`), [id]);

  const send = async (text: string) => {
    try {
      await api.post(`me/biz/thread/${id}/reply`, { text });
      await reload();
    } catch (e) {
      Alert.alert('Not sent', errorText(e));
      throw e;
    }
  };

  const t = data?.thread;
  return (
    <Screen title={t?.business || 'Business chat'} back footer={data ? <Composer onSend={send} /> : undefined}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && t ? (
        <>
          <Pressable accessibilityRole="link" disabled={!data.listing} onPress={() => Linking.openURL(data.listing)} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={{ width: 44, height: 44, backgroundColor: C.black, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {t.logo ? <Image source={{ uri: t.logo }} style={{ width: 44, height: 44 }} /> : <Icon name="tool" color={C.white} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>{t.business}</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>{[t.service, t.vehicle].filter(Boolean).join(' · ')}</Text>
            </View>
          </Pressable>
          <Text style={{ fontSize: F.small, color: C.sub }}>Businesses only ever see your username.</Text>
          <View style={{ gap: S.md }}>
            {data.messages.map((m) => (
              <MsgView key={m.id} m={m} onChange={reload} />
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function MsgView({ m, onChange }: { m: Msg; onChange: () => void }) {
  if (m.kind === 'system') return <SystemLine text={m.body} />;
  if (m.kind === 'text') return <Bubble mine={m.sender === 'member'} body={m.body} meta={m.when} />;
  if (m.kind === 'request')
    return (
      <Card style={{ alignSelf: 'flex-end', maxWidth: '90%', borderColor: C.black }}>
        <Tag label="YOUR QUOTE REQUEST" kind="black" />
        {m.service ? <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{m.service}</Text> : null}
        {m.vehicle ? <Text style={{ fontSize: F.small, color: C.sub }}>{m.vehicle}</Text> : null}
        {m.pref ? <Text style={{ fontSize: F.small, color: C.sub }}>Best time: {m.pref}</Text> : null}
        {m.body ? <Text style={{ fontSize: F.body, color: C.text }}>{m.body}</Text> : null}
        <Text style={{ fontSize: 11, color: C.faint }}>{m.when}</Text>
      </Card>
    );
  if (m.kind === 'quote') return <QuoteCard m={m} onChange={onChange} />;
  if (m.kind === 'booking' && typeof m.booking === 'object' && m.booking) {
    const b = m.booking;
    return (
      <Card style={{ borderColor: b.status === 'confirmed' ? C.red : C.line }}>
        <Tag label={STATUS[b.status] || b.status.toUpperCase()} kind={b.status === 'confirmed' ? 'red' : 'line'} />
        <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>{b.when}</Text>
        <Text style={{ fontSize: F.small, color: C.sub }}>{[b.service, b.vehicle, b.price_text].filter(Boolean).join(' · ')}</Text>
        {b.address ? <Text style={{ fontSize: F.small, color: C.text }}>{b.address}</Text> : null}
      </Card>
    );
  }
  return m.body ? <Bubble mine={m.sender === 'member'} body={m.body} meta={m.when} /> : null;
}

function QuoteCard({ m, onChange }: { m: Msg; onChange: () => void }) {
  const [pick, setPick] = useState(0);
  const [busy, setBusy] = useState('');
  const open = !m.answer && (m.slots ?? []).some((s) => s.free);

  const accept = async () => {
    if (!pick) return Alert.alert('Pick a time', 'Choose one of the times offered first.');
    setBusy('accept');
    try {
      await api.post(`me/biz/quote/${m.id}/accept`, { slot: pick });
      Alert.alert('Time requested', 'We\'ve held that time for you. The business will confirm the booking.');
      onChange();
    } catch (e) {
      Alert.alert('Could not book', errorText(e));
      onChange();
    } finally {
      setBusy('');
    }
  };
  const decline = async () => {
    setBusy('decline');
    try {
      await api.post(`me/biz/quote/${m.id}/decline`);
      onChange();
    } catch (e) {
      Alert.alert('Could not decline', errorText(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <Card style={{ borderColor: C.red, maxWidth: '96%' }}>
      <Tag label="QUOTE" kind="red" />
      <Text style={{ fontSize: 30, fontWeight: '900', color: C.text }}>{m.price_text}</Text>
      {m.covers ? <Text style={{ fontSize: F.body, color: C.text }}>Covers: {m.covers}</Text> : null}
      {m.note ? <Text style={{ fontSize: F.body, color: C.text }}>{m.note}</Text> : null}
      {m.estimate ? <Text style={{ fontSize: 12, color: C.sub }}>* {m.estimate}</Text> : null}
      {m.answer ? (
        <Tag label={m.answer === 'accepted' ? 'YOU PICKED A TIME' : 'YOU DECLINED'} kind="black" />
      ) : m.slots?.length ? (
        <>
          <Text style={{ fontSize: F.small, fontWeight: '800', color: C.text }}>Pick a time</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {m.slots.map((s) => {
              const on = pick === s.id;
              return (
                <Pressable
                  key={s.id}
                  disabled={!s.free}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on, disabled: !s.free }}
                  onPress={() => setPick(s.id)}
                  style={({ pressed }) => [{ borderWidth: 1.5, borderColor: on ? C.red : C.field, backgroundColor: on ? C.red : C.white, paddingHorizontal: 12, paddingVertical: 8, opacity: s.free ? 1 : 0.4 }, pressed && !on && { backgroundColor: C.hover }]}
                >
                  <Text style={{ fontSize: F.small, fontWeight: '800', color: on ? C.white : C.text }}>{s.day}</Text>
                  <Text style={{ fontSize: F.small, color: on ? C.white : C.sub }}>{s.free ? s.time : 'Taken'}</Text>
                </Pressable>
              );
            })}
          </View>
          {open ? (
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Btn label="Book this time" busy={busy === 'accept'} onPress={accept} style={{ flex: 1 }} />
              <Btn kind="line" label="No thanks" busy={busy === 'decline'} onPress={decline} />
            </View>
          ) : (
            <Text style={{ fontSize: F.small, color: C.sub }}>These times have gone. Message the business for new ones.</Text>
          )}
        </>
      ) : null}
      <Text style={{ fontSize: 11, color: C.faint }}>{m.when}</Text>
    </Card>
  );
}
