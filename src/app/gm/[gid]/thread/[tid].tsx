import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, View } from 'react-native';
import { Bubble, Composer } from '../../../../components/Chat';
import { ErrorBox, Loading, Screen } from '../../../../components/ui';
import { api, errorText } from '../../../../lib/api';
import { S } from '../../../../lib/theme';
import { useLoad } from '../../../../lib/useLoad';

type Msg = { id: number; group: boolean; who: string; body: string; when: string };

export default function GmThread() {
  const { gid, tid } = useLocalSearchParams<{ gid: string; tid: string }>();
  const { data, error, loading, reload } = useLoad<{ user: string; items: Msg[] }>(() => api.get(`groups/manage/${gid}/thread/${tid}`), [gid, tid]);
  const send = async (body: string) => {
    try {
      await api.post(`groups/manage/${gid}/thread/${tid}`, { body });
      await reload();
    } catch (e) {
      Alert.alert('Not sent', errorText(e));
      throw e;
    }
  };
  return (
    <Screen back title={data?.user ?? 'Message'} footer={data ? <Composer onSend={send} placeholder="Reply as the group" /> : undefined}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      <View style={{ gap: S.md }}>
        {data?.items.map((m) => (
          <Bubble key={m.id} mine={m.group} body={m.body} meta={`${m.who} · ${m.when}`} />
        ))}
      </View>
    </Screen>
  );
}
