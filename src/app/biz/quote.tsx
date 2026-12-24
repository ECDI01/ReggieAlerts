import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Btn, Empty, Field, FormError, Icon, Loading, Note, Screen, Section, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import type { BizSlot } from '../../lib/biz';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

const COVERS = ['Parts & labour', 'Labour only', 'Parts only'];

export default function BizQuote() {
  const { thread, p } = useLocalSearchParams<{ thread: string; p: string }>();
  const slots = useLoad(() => api.get<{ slots: BizSlot[] }>('bizdash/slots', { provider: p, days: 14 }), [p]);
  const [price, setPrice] = useState('');
  const [covers, setCovers] = useState(COVERS[0]);
  const [note, setNote] = useState('');
  const [pick, setPick] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const open = (slots.data?.slots ?? []).filter((s) => s.status === 'open');
  const days = open.reduce<Record<string, BizSlot[]>>((a, s) => ((a[s.day] = a[s.day] || []).push(s), a), {});
  const toggle = (id: number) => setPick(pick.includes(id) ? pick.filter((x) => x !== id) : pick.length >= 8 ? pick : [...pick, id]);

  const send = async () => {
    setErr('');
    if (!price.trim()) return setErr('Please add a price.');
    if (!pick.length) return setErr('Please tick at least one open time to offer.');
    setBusy(true);
    try {
      await api.post(`bizdash/thread/${thread}/quote`, { price, covers, note, slots: pick });
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Send a quote" footer={<Btn icon="send" label="Send quote" busy={busy} onPress={send} />}>
      <Field label="Price (including GST if you charge it)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="e.g. 380" />
      <Select label="What the price covers" value={covers} options={COVERS} onChange={setCovers} />
      <Field label="Note for the customer" optional value={note} onChangeText={setNote} multiline maxLength={600} style={{ minHeight: 100, textAlignVertical: 'top' }} placeholder="e.g. Front pads and rotors, includes a brake fluid check." />
      <Section title={`Times to offer${pick.length ? ` (${pick.length} picked)` : ''}`}>
        {slots.loading && !slots.data ? <Loading /> : null}
        {slots.data && !open.length ? (
          <Empty
            icon="calendar"
            title="No open times in the next 2 weeks"
            body="Add open times in your bookings calendar first, then come back to send the quote."
            action={<Btn kind="line" icon="calendar" label="Open calendar" onPress={() => router.push({ pathname: '/biz/calendar', params: { p } })} />}
          />
        ) : null}
        {Object.entries(days).map(([day, list]) => (
          <View key={day} style={{ gap: 6 }}>
            <Text style={{ fontWeight: '900', fontSize: F.small, color: C.sub }}>{day.toUpperCase()}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {list.map((s) => {
                const on = pick.includes(s.id);
                return (
                  <Pressable key={s.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${day} ${s.time}`} onPress={() => toggle(s.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: on ? C.red : C.field, backgroundColor: on ? C.red : pressed ? C.hover : C.white, paddingHorizontal: 12, minHeight: 44 })}>
                    {on ? <Icon name="check" size={16} color={C.white} /> : null}
                    <Text style={{ fontWeight: '800', color: on ? C.white : C.text }}>{s.time}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </Section>
      <FormError message={err} />
      <Note>The customer sees the price as an estimate and picks one of your times. That time is held for them until you confirm it.</Note>
      <View style={{ height: S.md }} />
    </Screen>
  );
}
