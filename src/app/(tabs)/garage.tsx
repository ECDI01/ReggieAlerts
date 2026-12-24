import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { CarCard } from '../../components/CarCard';
import { PushOffer } from '../../components/PushOffer';
import { ConfirmEmail } from '../../components/ConfirmEmail';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Btn, Empty, ErrorBox, Loading, Note, Screen, Section } from '../../components/ui';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import type { Me } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

export default function Garage() {
  const { user, refreshMe } = useSession();
  const { data, error, loading, refreshing, pull, reload } = useLoad<Me | null>(async () => {
    if (!user) return null;
    const m = await refreshMe();
    if (!m) await api.get('me'); // shows the real error
    return m;
  }, [user?.username]);

  if (!user)
    return (
      <Screen title="My garage">
        <SignInPrompt title="Your garage" body="Add your cars so people can message you about them. Keep your logbook, fuel, reminders and costs in one place." next="/garage" />
      </Screen>
    );

  const m = data?.membership;
  const full = m ? m.used >= m.allowance : false;

  return (
    <Screen title="My garage" refreshing={refreshing} onRefresh={pull}>
      <ConfirmEmail />
      <PushOffer />
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}

      {data ? (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>Hi {user.username}</Text>
              {m ? (
                <Text style={{ fontSize: F.small, color: C.sub, marginTop: 2 }}>
                  {m.tier_label} · {m.used} of {m.allowance} car{m.allowance === 1 ? '' : 's'}
                </Text>
              ) : null}
            </View>
          </View>

          <Section title="Your cars">
            {data.vehicles.length ? (
              <View style={{ gap: S.sm }}>
                {data.vehicles.map((v) => (
                  <CarCard key={v.id} v={v} onPress={() => router.push({ pathname: '/vehicle/[id]', params: { id: String(v.id) } })} />
                ))}
              </View>
            ) : (
              <Empty icon="truck" title="No cars yet" body="Add your first car so people can let you know if something's wrong with it." />
            )}
          </Section>

          {full ? (
            <View style={{ gap: S.sm }}>
              <Note title="Your garage is full">
                {`Your plan covers ${m!.allowance} car${m!.allowance === 1 ? '' : 's'}. Each extra car is ${typeof m!.next_price === 'number' ? money(m!.next_price, false) : m!.next_price} a year.`}
              </Note>
              <Btn label="Add more cars" icon="plus" onPress={() => router.push('/extra-cars')} />
            </View>
          ) : (
            <Btn label="Add a car" icon="plus" onPress={() => router.push('/vehicle/new')} />
          )}
        </>
      ) : null}
    </Screen>
  );
}
