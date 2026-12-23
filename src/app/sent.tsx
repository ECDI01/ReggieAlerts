import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Btn, Icon, P, Plate, Screen } from '../components/ui';
import { useSession } from '../lib/session';
import { C, F, S } from '../lib/theme';

export default function Sent() {
  const { rego = '', state = '' } = useLocalSearchParams<{ rego: string; state: string }>();
  const { user } = useSession();
  return (
    <Screen title="Message sent">
      <View style={{ alignItems: 'center', gap: S.lg, paddingVertical: S.xl }}>
        <View style={{ width: 72, height: 72, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" size={40} color={C.white} />
        </View>
        <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text, textAlign: 'center' }}>Thanks for looking out</Text>
        <Plate rego={rego} state={state} center />
        <P sub style={{ textAlign: 'center' }}>
          We've passed your message on. The owner gets a notification straight away. Your details stay private.
        </P>
      </View>
      <View style={{ gap: S.sm }}>
        <Btn label="Done" onPress={() => router.dismissTo('/')} />
        {!user ? <Btn kind="line" label="Register your own car, free" onPress={() => router.push('/register')} /> : null}
      </View>
    </Screen>
  );
}
