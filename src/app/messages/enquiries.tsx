import React from 'react';
import { Linking, Text, View } from 'react-native';
import { Card, Empty, ErrorBox, Loading, Note, Screen, Tag } from '../../components/ui';
import { api } from '../../lib/api';
import { when } from '../../lib/format';
import { useSession } from '../../lib/session';
import { C, F } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

type E = { id: number; kind: string; business: string; name: string; email: string; phone: string; vehicle: string; service: string; preferred: string; message: string; at: string; unread: boolean };

export default function Enquiries() {
  const { refreshMe } = useSession();
  const { data, error, loading, reload } = useLoad(async () => {
    const r = await api.get<{ enquiries: E[] }>('messages/enquiries');
    refreshMe();
    return r;
  }, []);
  return (
    <Screen title="Business enquiries" back>
      <Note>Older enquiries sent through your listing. New quote requests and chats arrive in your business dashboard.</Note>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.enquiries.length ? <Empty icon="briefcase" title="No enquiries" /> : null}
      {data?.enquiries.map((e) => (
        <Card key={e.id}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Tag label={e.kind === 'quote' ? 'QUOTE REQUEST' : 'MESSAGE'} kind={e.unread ? 'red' : 'line'} />
          </View>
          <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>
            {e.business} · {when(e.at)}
          </Text>
          <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>From {e.name}</Text>
          {[e.service, e.vehicle, e.preferred].filter(Boolean).length ? <Text style={{ fontSize: F.small, color: C.sub }}>{[e.service, e.vehicle, e.preferred].filter(Boolean).join(' · ')}</Text> : null}
          <Text style={{ fontSize: F.body, color: C.text, lineHeight: 22 }}>{e.message}</Text>
          {e.email ? <Text style={{ fontSize: F.small, color: C.text }} onPress={() => Linking.openURL(`mailto:${e.email}`)}>Email: {e.email}</Text> : null}
          {e.phone ? <Text style={{ fontSize: F.small, color: C.text }} onPress={() => Linking.openURL(`tel:${e.phone}`)}>Phone: {e.phone}</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}
