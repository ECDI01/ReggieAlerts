import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Plate, Card, Empty, ErrorBox, Field, FormError, Loading, Note, Screen, Section, Select, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

type Shop = {
  business_name: string;
  vehicles: { access_id: number; vehicle_id: number | null; rego: string; state: string; desc: string; status: 'requested' | 'approved' | 'declined' | 'revoked' | string; requested: string }[];
};

const STATUS: Record<string, { label: string; kind: 'red' | 'black' | 'line' }> = {
  requested: { label: 'WAITING FOR THE OWNER', kind: 'line' },
  approved: { label: 'ACCESS GIVEN', kind: 'red' },
  declined: { label: 'DECLINED', kind: 'line' },
  revoked: { label: 'ACCESS REMOVED', kind: 'line' },
};

export default function CustomerLogbooks() {
  const { config } = useSession();
  const { data, error, loading, refreshing, reload, pull } = useLoad<Shop>(() => api.get('workshop/me'), []);
  const [rego, setRego] = useState('');
  const [state, setState] = useState('QLD');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const ask = async () => {
    setErr('');
    if (rego.trim().length < 2) return setErr('Please type the rego.');
    setBusy(true);
    try {
      await api.post('workshop/request', { rego, state, note });
      setRego('');
      setNote('');
      Alert.alert('Request sent', "We've asked the owner. Once they say yes, you can add to this car's logbook.");
      await reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Customer logbooks" refreshing={refreshing} onRefresh={pull}>
      <Text style={{ fontSize: F.body, color: C.text }}>Add your work to a customer's digital logbook. The owner says yes first, and accepts every entry you add.</Text>
      <Section title="Ask for access">
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={{ flex: 2 }}>
            <Field label="Rego" value={rego} onChangeText={(t) => setRego(t.toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={10} />
          </View>
          <View style={{ flex: 1 }}>
            <Select label="State" value={state} options={config?.states ?? ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT']} onChange={setState} />
          </View>
        </View>
        <Field label="Note for the owner" optional value={note} onChangeText={setNote} maxLength={255} placeholder="e.g. For your service on Tuesday" />
        <FormError message={err} />
        <Btn icon="send" label="Send request" busy={busy} onPress={ask} />
      </Section>

      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.vehicles.length ? <Empty icon="book" title="No customer cars yet" body="Ask for access with the car's rego. The owner needs a Reggie Alerts account." /> : null}
      {data?.vehicles.length ? (
        <Section title="Your customers' cars">
          {data.vehicles.map((v) => {
            const st = STATUS[v.status] ?? { label: v.status.toUpperCase(), kind: 'line' as const };
            return (
              <Card key={v.access_id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                  <Plate rego={v.rego} state={v.state} size="sm" />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Tag label={st.label} kind={st.kind} />
                    {v.desc ? <Text style={{ fontSize: F.small, color: C.sub }}>{v.desc}</Text> : null}
                  </View>
                </View>
                {v.status === 'approved' && v.vehicle_id ? <Btn icon="plus" label="Add logbook entry" onPress={() => router.push({ pathname: '/vehicle/[id]/log-new', params: { id: String(v.vehicle_id), shop: '1' } })} /> : null}
              </Card>
            );
          })}
        </Section>
      ) : null}
      <Note>Your business name is added to each entry. The owner sees it waiting for approval in their logbook.</Note>
    </Screen>
  );
}
