import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { api, errorText } from '../lib/api';
import { BOOKING_STATUS, type BizBooking } from '../lib/biz';
import { C, F, S } from '../lib/theme';
import { Btn, Card, Tag } from './ui';

/** A booking a customer asked for, with Confirm and "Doesn't suit" while it's waiting. */
export function BookingCard({ b, onChange }: { b: BizBooking; onChange: () => void }) {
  const [busy, setBusy] = useState('');
  const confirm = async () => {
    setBusy('ok');
    try {
      await api.post(`bizdash/booking/${b.id}/confirm`);
      onChange();
    } catch (e) {
      Alert.alert('Could not confirm', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const decline = () =>
    Alert.alert('Ask for another time?', 'The customer is told this time doesn\'t suit and can pick another one you offered.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Doesn\'t suit',
        style: 'destructive',
        onPress: async () => {
          setBusy('no');
          try {
            await api.post(`bizdash/booking/${b.id}/decline`, { note: '' });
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
    <Card style={{ borderColor: b.status === 'requested' ? C.red : C.line }}>
      <Tag label={BOOKING_STATUS[b.status] || b.status.toUpperCase()} kind={b.status === 'requested' ? 'red' : b.status === 'confirmed' ? 'black' : 'line'} />
      <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>{b.when}</Text>
      <Text style={{ fontSize: F.small, color: C.sub }}>{[b.customer, b.service, b.vehicle, b.price_text].filter(Boolean).join(' · ')}</Text>
      {b.status === 'requested' ? (
        <View style={{ flexDirection: 'row', gap: S.sm, marginTop: S.xs }}>
          <Btn label="Confirm booking" icon="check" busy={busy === 'ok'} onPress={confirm} style={{ flex: 1 }} />
          <Btn label="Doesn't suit" kind="line" busy={busy === 'no'} onPress={decline} style={{ flex: 1 }} />
        </View>
      ) : null}
    </Card>
  );
}
