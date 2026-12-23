import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { AnimatedTick } from '../components/AnimatedTick';
import { Btn, P, Plate, Screen } from '../components/ui';
import { useSession } from '../lib/session';
import { C, S } from '../lib/theme';

export default function Sent() {
  const { rego = '', state = '' } = useLocalSearchParams<{ rego: string; state: string }>();
  const { user } = useSession();
  return (
    <Screen title="Message sent" scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', padding: S.xl, gap: 40 }}>
        <View style={{ alignItems: 'center', gap: S.xxl }}>
          <AnimatedTick />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ alignSelf: 'stretch', fontSize: 26, fontWeight: '900', color: C.text, textAlign: 'center' }}>
            Thanks for contacting
          </Text>
          <Plate rego={rego} state={state} center />
          <P sub style={{ textAlign: 'center', paddingHorizontal: S.md }}>
            We've passed your message on. The owner gets a notification straight away. Your details stay private.
          </P>
        </View>
        <View style={{ gap: S.sm }}>
          <Btn label="Done" onPress={() => router.dismissTo('/')} />
          {!user ? <Btn kind="line" label="Register your own car, free" onPress={() => router.push('/register')} /> : null}
        </View>
      </View>
    </Screen>
  );
}
