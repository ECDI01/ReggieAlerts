import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Loading, Note, Screen, Section, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { when } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Access = { id: number; workshop: string; licence: string; status: 'requested' | 'approved'; note: string; requested: string };

export default function Workshops() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshMe } = useSession();
  const { data, error, loading, reload, refreshing, pull } = useLoad(() => api.get<{ access: Access[] }>(`vehicles/${id}/mechanics`), [id]);
  const [busy, setBusy] = useState('');
  const rows = data?.access ?? [];

  const act = async (a: Access, action: 'approve' | 'decline' | 'revoke') => {
    setBusy(`${a.id}${action}`);
    try {
      await api.post(`mechanic-access/${a.id}`, { action });
      reload();
      refreshMe();
    } catch (e) {
      Alert.alert('Could not save', errorText(e));
    } finally {
      setBusy('');
    }
  };

  const asked = rows.filter((a) => a.status === 'requested');
  const ok = rows.filter((a) => a.status === 'approved');

  return (
    <Screen title="Workshops" back refreshing={refreshing} onRefresh={pull}>
      <Note>Businesses on Reggie Alerts can ask to add service records to your logbook. You choose who, and you accept each entry before it's added.</Note>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !rows.length ? <Empty icon="tool" title="No workshops" body="When your mechanic asks to add to your logbook, you'll see it here." /> : null}
      {asked.length ? (
        <Section title="Asking for access">
          {asked.map((a) => (
            <Card key={a.id}>
              <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{a.workshop}</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>
                Asked {when(a.requested)}
                {a.licence ? ` · licence ${a.licence}` : ''}
              </Text>
              {a.note ? <Text style={{ fontSize: F.body, color: C.text }}>"{a.note}"</Text> : null}
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                <Btn small label="Allow" busy={busy === `${a.id}approve`} onPress={() => act(a, 'approve')} style={{ flex: 1 }} />
                <Btn small kind="line" label="Decline" busy={busy === `${a.id}decline`} onPress={() => act(a, 'decline')} style={{ flex: 1 }} />
              </View>
            </Card>
          ))}
        </Section>
      ) : null}
      {ok.length ? (
        <Section title="Allowed">
          {ok.map((a) => (
            <Card key={a.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text, flex: 1 }}>{a.workshop}</Text>
                <Tag label="ALLOWED" kind="black" />
              </View>
              <Btn small kind="line" label="Remove access" busy={busy === `${a.id}revoke`} onPress={() => Alert.alert('Remove access?', `${a.workshop} won't be able to add to your logbook.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => act(a, 'revoke') }])} style={{ alignSelf: 'flex-start' }} />
            </Card>
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}
