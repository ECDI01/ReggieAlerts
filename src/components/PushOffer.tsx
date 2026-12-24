import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { markPushOffered, shouldOfferPush, turnOnPush } from '../lib/push';
import { useSession } from '../lib/session';
import { C, F, S } from '../lib/theme';
import { Btn, Icon } from './ui';

/** A one-time card asking signed-in members to turn on phone notifications. */
export function PushOffer() {
  const { user } = useSession();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      shouldOfferPush()
        .then(setShow)
        .catch(() => {});
    }, [user]),
  );

  if (!user || !show) return null;
  const on = async () => {
    setBusy(true);
    const r = await turnOnPush();
    setBusy(false);
    if (r.ok) setShow(false);
    else setMsg(r.reason || 'Could not turn on notifications.');
  };
  const later = async () => {
    await markPushOffered();
    setShow(false);
  };
  return (
    <View style={{ backgroundColor: C.black, padding: S.lg, gap: S.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
        <Icon name="bell" color={C.red} />
        <Text style={{ color: C.white, fontWeight: '900', fontSize: F.large }}>Turn on notifications?</Text>
      </View>
      <Text style={{ color: '#CFCFCF', fontSize: F.small, lineHeight: 20 }}>Find out straight away when someone messages you about your car, a business replies to you, or there's a stolen car alert.</Text>
      {msg ? <Text style={{ color: '#FF8A8A', fontSize: F.small }}>{msg}</Text> : null}
      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <Btn label="Turn on" kind="red" busy={busy} onPress={on} style={{ flex: 1 }} />
        <Btn label="Not now" kind="line" onPress={later} style={{ flex: 1, backgroundColor: C.white }} />
      </View>
    </View>
  );
}
