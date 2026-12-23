import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Btn, Icon, P, Plate, Screen } from '../components/ui';
import { useSession } from '../lib/session';
import { C, S } from '../lib/theme';

const YELLOW = '#FFC400';

export default function Sent() {
  const { rego = '', state = '' } = useLocalSearchParams<{ rego: string; state: string }>();
  const { user } = useSession();
  return (
    <Screen title="Message sent" scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', padding: S.lg, gap: S.xl }}>
        <View style={{ alignItems: 'center', gap: S.lg }}>
          <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={48} color={C.black} />
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ alignSelf: 'stretch', fontSize: 26, fontWeight: '900', color: C.text, textAlign: 'center' }}>
            Thanks for looking out
          </Text>
          <Plate rego={rego} state={state} center />
          <P sub style={{ textAlign: 'center' }}>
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
