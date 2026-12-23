import React from 'react';
import { Linking, Text, View } from 'react-native';
import { Bubble } from '../../components/Chat';
import { Btn, Card, Empty, ErrorBox, Loading, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { when } from '../../lib/format';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

type T = { id: number; subject: string; message: string; sent: string; reply: string; replied_by: string; replied_at: string | null };

export default function Team() {
  const { config, refreshMe } = useSession();
  const { data, error, loading, reload } = useLoad(async () => {
    const r = await api.get<{ messages: T[] }>('messages/team');
    refreshMe();
    return r;
  }, []);
  const email = config?.contact?.email || 'ecdi@mail.com';
  return (
    <Screen title="Reggie Alerts team" back>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.messages.length ? <Empty icon="life-buoy" title="No messages yet" body="When you contact us, your messages and our replies show here." /> : null}
      {data?.messages.map((m) => (
        <Card key={m.id}>
          <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{m.subject}</Text>
          <View style={{ gap: S.md }}>
            <Bubble mine body={m.message} meta={`You · ${when(m.sent)}`} />
            {m.reply ? <Bubble mine={false} body={m.reply} meta={`${m.replied_by || 'Reggie Alerts team'} · ${when(m.replied_at)}`} /> : <Text style={{ fontSize: F.small, color: C.sub }}>We'll reply by email and here.</Text>}
          </View>
        </Card>
      ))}
      <Btn kind="line" icon="mail" label={`Email us at ${email}`} onPress={() => Linking.openURL(`mailto:${email}`)} />
    </Screen>
  );
}
