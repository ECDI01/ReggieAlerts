import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback } from 'react';
import { Text, View } from 'react-native';
import { Card, Empty, ErrorBox, Loading, Screen } from '../../../components/ui';
import { api } from '../../../lib/api';
import { C, F } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Thread = { id: number; user: string; unread: number; last: string; when: string };

export default function GmMessages() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<{ items: Thread[] }>(() => api.get(`groups/manage/${gid}/threads`), [gid]);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  return (
    <Screen back title="Messages from members" refreshing={refreshing} onRefresh={pull}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.items.length ? <Empty icon="message-square" title="No messages yet" body="When a member messages the group privately, it shows here for the owner and admins." /> : null}
      {data?.items.map((t) => (
        <Card key={t.id} onPress={() => router.push({ pathname: '/gm/[gid]/thread/[tid]', params: { gid, tid: String(t.id) } })} accessibilityLabel={`${t.user}${t.unread ? `, ${t.unread} new` : ''}`} style={t.unread ? { borderColor: C.red } : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{t.user}</Text>
            {t.unread ? <Text style={{ color: C.red, fontWeight: '900', fontSize: F.small }}>{t.unread} new</Text> : null}
            <Text style={{ marginLeft: 'auto', fontSize: 12, color: C.sub }}>{t.when}</Text>
          </View>
          <Text style={{ fontSize: F.small, color: C.text }} numberOfLines={2}>
            {t.last}
          </Text>
        </Card>
      ))}
    </Screen>
  );
}
