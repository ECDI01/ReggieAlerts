import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Card, Empty, ErrorBox, Loading, Screen, Tag } from '../../components/ui';
import { api } from '../../lib/api';
import type { BizThread } from '../../lib/biz';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'requests', label: 'Requests' },
  { key: 'booked', label: 'Booked' },
  { key: 'chats', label: 'Chats' },
];

export default function BizInbox() {
  const { p } = useLocalSearchParams<{ p: string }>();
  const [filter, setFilter] = useState('');
  const { data, error, loading, refreshing, reload, pull } = useLoad(() => api.get<{ threads: BizThread[] }>('bizdash/inbox', { provider: p, filter }), [p, filter]);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  return (
    <Screen back title="Messages & quotes" refreshing={refreshing} onRefresh={pull}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((f) => (
          <Pressable key={f.key} accessibilityRole="button" accessibilityState={{ selected: filter === f.key }} onPress={() => setFilter(f.key)} style={({ pressed }) => ({ borderWidth: 1.5, borderColor: filter === f.key ? C.red : C.field, backgroundColor: filter === f.key ? C.red : pressed ? C.hover : C.white, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' })}>
            <Text style={{ fontWeight: '800', fontSize: F.small, color: filter === f.key ? C.white : C.text }}>{f.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.threads.length ? <Empty icon="inbox" title="Nothing here yet" body="When a customer sends a quote request or a message, it shows here." /> : null}
      {data?.threads.map((t) => (
        <Card key={t.id} onPress={() => router.push({ pathname: '/biz/thread/[id]', params: { id: String(t.id), p } })} accessibilityLabel={`${t.customer}, ${t.tag}`} style={t.unread ? { borderColor: C.red } : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Tag label={t.tag} kind={t.tag.includes('REQUEST') ? 'red' : t.tag === 'BOOKED' ? 'black' : 'line'} />
            {t.unread ? <Text style={{ color: C.red, fontWeight: '900', fontSize: F.small }}>{t.unread} new</Text> : null}
            <Text style={{ marginLeft: 'auto', fontSize: 12, color: C.sub }}>{t.when}</Text>
          </View>
          <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{t.customer}</Text>
          <Text style={{ fontSize: F.small, color: C.sub }}>{[t.service, t.vehicle].filter(Boolean).join(' · ')}</Text>
          {t.preview ? (
            <Text style={{ fontSize: F.small, color: C.text }} numberOfLines={2}>
              {t.preview}
            </Text>
          ) : null}
          {t.booking && typeof t.booking === 'object' ? <Text style={{ fontSize: F.small, fontWeight: '800', color: C.text, marginTop: S.xs }}>{t.booking.when}</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}
