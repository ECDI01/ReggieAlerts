import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Image, Linking, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Loading, Note, P, Plate, Screen, Tag } from '../components/ui';
import { api } from '../lib/api';
import { carName } from '../lib/format';
import { useSession } from '../lib/session';
import { C, F, S } from '../lib/theme';
import type { Match } from '../lib/types';
import { useLoad } from '../lib/useLoad';

type Res = { found: boolean; vehicles: Match[] };

export default function Lookup() {
  const { rego = '', state = '' } = useLocalSearchParams<{ rego: string; state: string }>();
  const { config } = useSession();
  const { data, error, loading, reload } = useLoad(() => api.get<Res>('search', { rego, state }), [rego, state]);
  const police = config?.stolen;

  return (
    <Screen title="Plate lookup" back>
      <View style={{ alignItems: 'center', paddingVertical: S.sm }}>
        <Plate rego={data?.vehicles?.[0]?.rego || rego} state={state} size="lg" center />
      </View>

      {loading ? <Loading label="Checking the plate…" /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}

      {data && !data.found ? (
        <Empty
          icon="help-circle"
          title="This plate isn't on Reggie Alerts yet"
          body="The owner hasn't registered this car, so we can't pass on a message. If it's urgent or dangerous, call the police. If a car is blocking you on private property, contact the property manager."
          action={<Btn kind="line" small label="Check the plate and state" onPress={() => router.back()} />}
        />
      ) : null}

      {data?.vehicles?.map((v, i) => (
        <Card key={i} style={{ padding: 0, gap: 0 }}>
          {v.photo ? <Image source={{ uri: v.photo }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} accessibilityLabel="Photo of the car" /> : null}
          <View style={{ padding: S.lg, gap: S.md }}>
            {v.stolen ? <Tag kind="red" label="REPORTED STOLEN" /> : null}
            <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>{carName(v) || 'Registered car'}</Text>
            <View style={{ gap: 6 }}>
              {v.colour ? <Line k="Colour" v={v.colour} /> : null}
              {v.features?.length ? <Line k="Features" v={v.features.join(', ')} /> : null}
            </View>
            <P sub style={{ fontSize: F.small }}>
              Check this matches the car in front of you before you send a message.
            </P>
            {v.stolen ? (
              <Note kind="warn" title="Don't approach the car">
                <Text style={{ fontSize: F.small, color: C.text, lineHeight: 19 }}>
                  This car has been reported stolen{v.police_ref ? ` (police reference ${v.police_ref})` : ''}. If you see it, tell the police and where it is. Call 000 if a crime is happening now.
                </Text>
                {police?.police_tel ? (
                  <Btn small kind="black" icon="phone" label={`Call ${police.police_label || 'police'}${police.police_phone ? ' ' + police.police_phone : ''}`} onPress={() => Linking.openURL(`tel:${police.police_tel}`)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
                ) : null}
              </Note>
            ) : null}
            <Btn
              label="Message the owner"
              icon="message-square"
              onPress={() => router.push({ pathname: '/message', params: { rego: v.rego || rego, state: v.state || state, car: carName(v) } })}
            />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: S.md }}>
      <Text style={{ width: 80, fontSize: F.small, color: C.sub, fontWeight: '700' }}>{k}</Text>
      <Text style={{ flex: 1, fontSize: F.body, color: C.text }}>{v}</Text>
    </View>
  );
}
