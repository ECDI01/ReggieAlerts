import { router, useFocusEffect } from 'expo-router';
import { ConfirmEmail } from '../../components/ConfirmEmail';
import React, { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Badge, Button, Card, Empty, H2, Notice, P, Plate, Screen } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { radius, space } from '../../lib/theme';

function GarageList() {
  const { me, refreshMe } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  useFocusEffect(
    useCallback(() => {
      refreshMe();
    }, [refreshMe]),
  );
  const vehicles: any[] = me?.vehicles ?? [];
  const m = me?.membership ?? {};
  const pull = async () => {
    setRefreshing(true);
    await refreshMe();
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={pull}>
      <ConfirmEmail />
      {m.tier_label ? (
        <P muted style={{ marginBottom: space.md }}>
          {m.tier_label}
          {m.member_number ? ` #${m.member_number}` : ''} · {m.used ?? vehicles.length} of {m.allowance ?? '?'} vehicle{m.allowance === 1 ? '' : 's'}
        </P>
      ) : null}
      {me && vehicles.length === 0 ? (
        <Card>
          <Empty icon="car-sport-outline" title="No cars yet" text="Add your car so people can reach you about it, and keep its logbook, reminders and fuel in one place." />
        </Card>
      ) : null}
      {vehicles.map((v) => {
        const todo = (v.pending_logs || 0) + (v.mech_requests || 0);
        return (
          <Card key={String(v.id)} onPress={() => router.push({ pathname: '/vehicle/[id]', params: { id: String(v.id) } })}>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              {v.photo ? <Image source={{ uri: v.photo }} style={{ width: 72, height: 72, borderRadius: radius.md }} /> : null}
              <View style={{ flex: 1 }}>
                <H2>{[v.year, v.make, v.model].filter(Boolean).join(' ') || v.rego}</H2>
                <Plate text={String(v.rego)} state={String(v.state)} />
              </View>
              <View style={{ gap: 6, alignItems: 'flex-end' }}>
                {v.stolen ? <Badge text="Stolen" kind="danger" /> : null}
                {v.verified ? <Badge text="Verified" kind="ok" /> : null}
                {v.status && v.status !== 'active' ? <Badge text="Needs proof" kind="warn" /> : null}
              </View>
            </View>
            {todo ? <P style={{ marginTop: space.sm, fontWeight: '700' }}>{todo} thing{todo === 1 ? '' : 's'} need your OK in the logbook</P> : null}
            {v.unread ? <P muted style={{ marginTop: 4 }}>{v.unread} unread message{v.unread === 1 ? '' : 's'} about this car (see Messages)</P> : null}
          </Card>
        );
      })}
      {m.used !== undefined && m.used >= m.allowance ? (
        <Notice kind="info" text={`Your plan covers ${m.allowance} vehicle${m.allowance === 1 ? '' : 's'}. Extra vehicles are a small yearly fee: contact us to add one.`} />
      ) : (
        <Button title="Add a car" icon="add-circle" onPress={() => router.push('/vehicle/form')} />
      )}
    </Screen>
  );
}

export default function Garage() {
  const { signedIn } = useAuth();
  if (!signedIn) {
    return <SignInPrompt icon="car-sport-outline" title="Your garage" text="Sign in to add your cars, keep the logbook and get messages when someone needs to reach you." />;
  }
  return <GarageList />;
}
