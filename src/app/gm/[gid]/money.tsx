import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, ErrorBox, Loading, Note, Screen, Section } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { openWeb } from '../../../lib/checkout';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Order = { id: number; event: string; user: string; items: string; amount: string; code: string; checked: boolean; when: string };
type Res = { group: { connect: boolean; connect_started: boolean; plan: string; is_owner: boolean; membership: string; price: string }; orders: Order[]; total: string; count: number; paid_members: number; stripe: boolean };

export default function GmMoney() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<Res>(() => api.get(`groups/manage/${gid}/money`), [gid]);
  const [busy, setBusy] = useState(false);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  if (loading && !data) return <Screen back title="Payouts & money"><Loading /></Screen>;
  if (error || !data) return <Screen back title="Payouts & money"><ErrorBox message={error || 'Not found.'} onRetry={reload} /></Screen>;
  const g = data.group;

  const connect = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ url: string }>(`groups/manage/${gid}/connect`);
      await openWeb(r.url);
      reload();
    } catch (e) {
      Alert.alert('Payouts', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Payouts & money" refreshing={refreshing} onRefresh={pull}>
      <Card>
        <Text style={{ fontSize: F.small, color: C.sub }}>Taken through Reggie</Text>
        <Text style={{ fontSize: 30, fontWeight: '900', color: C.text }}>{data.total}</Text>
        <Text style={{ fontSize: F.small, color: C.text }}>
          {data.count} payment{data.count === 1 ? '' : 's'} · {data.paid_members} paid member{data.paid_members === 1 ? '' : 's'}
          {g.membership === 'paid' ? ` · membership ${g.price}` : ''}
        </Text>
      </Card>
      <Section title="Payouts to your bank">
        {g.connect ? (
          <Note title="Payouts are set up">Ticket, membership and sponsor money goes to your group's bank account through Stripe.</Note>
        ) : g.is_owner ? (
          <View style={{ gap: S.sm }}>
            <Text style={{ fontSize: F.body, color: C.text }}>{g.connect_started ? 'You started setting up payouts. Finish it to get paid.' : 'Connect a bank account so money from tickets, memberships and sponsors can be paid to your group.'}</Text>
            <Btn icon="external-link" label={g.connect_started ? 'Finish setting up payouts' : 'Set up payouts'} busy={busy} onPress={connect} />
            <Text style={{ fontSize: 12, color: C.sub }}>This opens Stripe's secure page. Stripe checks the group's details and bank account.</Text>
          </View>
        ) : (
          <Note>Only the group's owner can set up payouts.</Note>
        )}
      </Section>
      {data.orders?.length ? (
        <Section title="Recent ticket sales">
          {data.orders.map((o) => (
            <View key={o.id} style={{ flexDirection: 'row', gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: C.text }}>{o.event}</Text>
                <Text style={{ fontSize: 12, color: C.sub }}>
                  {o.user} · {o.items} · {o.when}
                  {o.checked ? ' · checked in' : ''}
                </Text>
              </View>
              <Text style={{ fontWeight: '900', color: C.text }}>{o.amount}</Text>
            </View>
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}
