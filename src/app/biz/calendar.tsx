import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { BookingCard } from '../../components/BizBookingCard';
import { Btn, Card, DateField, ErrorBox, FormError, Icon, Loading, Note, Screen, Section, Select, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import type { BizBooking, BizSlot } from '../../lib/biz';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TIMES = Array.from({ length: 33 }, (_, i) => {
  const h = 5 + Math.floor(i / 2);
  const m = i % 2 ? '30' : '00';
  const v = `${pad(h)}:${m}`;
  return { value: v, label: `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}` };
});
const LENGTHS = [
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1½ hours' },
  { value: '120', label: '2 hours' },
  { value: '180', label: '3 hours' },
  { value: '240', label: 'Half a day (4 hours)' },
  { value: '480', label: 'Full day (8 hours)' },
];

type Res = { provider: number; from: string; days: number; slots: BizSlot[]; waiting: BizBooking[] };

export default function BizCalendar() {
  const { p } = useLocalSearchParams<{ p: string }>();
  const [from, setFrom] = useState(() => ymd(new Date()));
  const { data, error, loading, refreshing, reload, pull } = useLoad(() => api.get<Res>('bizdash/slots', { provider: p, from, days: 7 }), [p, from]);
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(() => ymd(new Date(Date.now() + 86400000)));
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('16:00');
  const [mins, setMins] = useState('60');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const shift = (days: number) => {
    const d = new Date(from + 'T00:00:00');
    d.setDate(d.getDate() + days);
    setFrom(ymd(d));
  };
  const endDate = (() => {
    const d = new Date(from + 'T00:00:00');
    d.setDate(d.getDate() + 6);
    return d;
  })();
  const label = (d: Date) => d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

  const add = async () => {
    setErr('');
    if (end <= start) return setErr('The finish time needs to be after the start time.');
    setBusy(true);
    try {
      const r = await api.post<{ added?: number; message?: string }>('bizdash/slots', { provider: p, date, from: start, to: end, mins: Number(mins) });
      Alert.alert('Open times added', r.message || `${r.added ?? 'Your'} open times are in your calendar.`);
      setAdding(false);
      setFrom(date);
      await reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = (s: BizSlot) =>
    Alert.alert('Remove this open time?', `${s.day}, ${s.time}`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.post(`bizdash/slot/${s.id}/delete`);
            await reload();
          } catch (e) {
            Alert.alert('Sorry', errorText(e));
          }
        },
      },
    ]);

  const days = (data?.slots ?? []).reduce<Record<string, BizSlot[]>>((a, s) => ((a[s.day] = a[s.day] || []).push(s), a), {});

  return (
    <Screen back title="Bookings calendar" refreshing={refreshing} onRefresh={pull}>
      {data?.waiting?.length ? (
        <Section title={`Waiting for you (${data.waiting.length})`}>
          {data.waiting.map((b) => (
            <BookingCard key={b.id} b={b} onChange={reload} />
          ))}
        </Section>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.black, padding: S.sm }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={() => shift(-7)} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.black3 : 'transparent' })}>
          <Icon name="chevron-left" color={C.white} />
        </Pressable>
        <Text style={{ color: C.white, fontWeight: '900', fontSize: F.body }}>
          {label(new Date(from + 'T00:00:00'))} – {label(endDate)}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week" onPress={() => shift(7)} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.black3 : 'transparent' })}>
          <Icon name="chevron-right" color={C.white} />
        </Pressable>
      </View>

      {adding ? (
        <Card>
          <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>Add open times</Text>
          <DateField label="Day" value={date} onChange={setDate} />
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <View style={{ flex: 1 }}>
              <Select label="From" value={start} options={TIMES} onChange={setStart} />
            </View>
            <View style={{ flex: 1 }}>
              <Select label="Until" value={end} options={TIMES} onChange={setEnd} />
            </View>
          </View>
          <Select label="Each booking is" value={mins} options={LENGTHS} onChange={setMins} />
          <FormError message={err} />
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Btn label="Add times" icon="plus" busy={busy} onPress={add} style={{ flex: 1 }} />
            <Btn label="Cancel" kind="line" onPress={() => setAdding(false)} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : (
        <Btn kind="black" icon="plus" label="Add open times" onPress={() => setAdding(true)} />
      )}

      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.slots.length ? <Note>No open times this week. Add some so customers can book you, and so you can offer them in quotes.</Note> : null}
      {Object.entries(days).map(([day, list]) => (
        <Section key={day} title={day}>
          {list.map((s) => {
            const b = typeof s.booking === 'object' && s.booking ? s.booking : null;
            return (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: s.status === 'open' ? C.line : s.status === 'held' ? C.red : C.black, paddingHorizontal: S.md, minHeight: 56 }}>
                <Text style={{ width: 72, fontWeight: '900', color: C.text }}>{s.time}</Text>
                <View style={{ flex: 1, paddingVertical: 8, gap: 2 }}>
                  {b ? (
                    <>
                      <Text style={{ fontWeight: '800', color: C.text }}>{b.customer}</Text>
                      <Text style={{ fontSize: F.small, color: C.sub }} numberOfLines={1}>
                        {[b.service, b.vehicle].filter(Boolean).join(' · ')}
                      </Text>
                    </>
                  ) : (
                    <Text style={{ color: C.sub }}>Open · {s.mins} min</Text>
                  )}
                </View>
                {s.status === 'open' ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${s.time}`} onPress={() => remove(s)} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.hover : 'transparent' })}>
                    <Icon name="trash-2" size={18} color={C.sub} />
                  </Pressable>
                ) : (
                  <Tag label={s.status === 'held' ? 'TO CONFIRM' : 'BOOKED'} kind={s.status === 'held' ? 'red' : 'black'} />
                )}
              </View>
            );
          })}
        </Section>
      ))}
    </Screen>
  );
}
