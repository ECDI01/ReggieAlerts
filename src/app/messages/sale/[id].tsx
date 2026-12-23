import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Bubble, Composer } from '../../../components/Chat';
import { Btn, Card, ErrorBox, Loading, Screen, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { when } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Thread = {
  id: number;
  role: 'selling' | 'buying';
  blocked: boolean;
  with: string;
  title: string;
  price: string;
  status: string;
  photo: string;
  messages: { mine: boolean; body: string; at: string }[];
};

export default function SaleChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshMe } = useSession();
  const { data: t, error, loading, reload } = useLoad(async () => {
    const r = await api.get<Thread>(`sale-threads/${id}`);
    refreshMe();
    return r;
  }, [id]);

  const send = async (body: string) => {
    try {
      await api.post(`sale-threads/${id}`, { body });
      await reload();
    } catch (e) {
      Alert.alert('Not sent', errorText(e));
      throw e;
    }
  };

  const block = () =>
    Alert.alert(`Block ${t?.with || 'this buyer'}?`, 'They won\'t be able to message you about this car, and they won\'t be told.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          try {
            const r = await api.post<{ message: string }>(`sale-threads/${id}`, { action: 'block' });
            Alert.alert('Blocked', r.message);
            reload();
          } catch (e) {
            Alert.alert('Could not block', errorText(e));
          }
        },
      },
    ]);

  return (
    <Screen
      title={t ? (t.role === 'selling' ? `Buyer: ${t.with}` : `Seller: ${t.with}`) : 'Car sale chat'}
      back
      footer={t ? <Composer onSend={send} disabled={t.blocked ? 'This chat is blocked.' : t.status === 'sold' ? 'This car has been sold.' : undefined} /> : undefined}
    >
      {loading && !t ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {t ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, padding: S.md }}>
            {t.photo ? <Image source={{ uri: t.photo }} style={{ width: 72, height: 54, backgroundColor: C.hover }} /> : null}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }} numberOfLines={1}>
                {t.title}
              </Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>{t.price}</Text>
            </View>
            <Tag label={t.role === 'selling' ? 'SELLING' : 'BUYING'} kind={t.role === 'selling' ? 'red' : 'black'} />
          </Card>
          <Text style={{ fontSize: F.small, color: C.sub }}>Never send money before you've seen the car. Meet somewhere public.</Text>
          <View style={{ gap: S.md }}>
            {t.messages.map((m, i) => (
              <Bubble key={i} mine={m.mine} body={m.body} meta={when(m.at)} />
            ))}
          </View>
          {t.role === 'selling' && !t.blocked ? <Btn kind="ghost" small icon="slash" label="Block this buyer" onPress={block} /> : null}
        </>
      ) : null}
    </Screen>
  );
}
