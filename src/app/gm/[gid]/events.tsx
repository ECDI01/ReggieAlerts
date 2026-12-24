import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback } from 'react';
import { Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Loading, Screen, Tag } from '../../../components/ui';
import { api } from '../../../lib/api';
import { C, F, S } from '../../../lib/theme';
import type { EventCard } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

type GmEvent = EventCard & { when: string; past: boolean; maybe: number; sold: number; reason: string };

export default function GmEvents() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<{ items: GmEvent[] }>(() => api.get(`groups/manage/${gid}/events`), [gid]);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const items = data?.items ?? [];
  const coming = items.filter((e) => !e.past);
  const past = items.filter((e) => e.past);
  return (
    <Screen back title="Events" refreshing={refreshing} onRefresh={pull} footer={<Btn icon="plus" label="New event" onPress={() => router.push({ pathname: '/gm/[gid]/event', params: { gid } })} />}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !items.length ? <Empty icon="calendar" title="No events yet" body="Add your first meet, run, show or ride. Free events are always free to post." /> : null}
      {[...coming, ...past].map((e, i) => (
        <React.Fragment key={e.id}>
          {i === coming.length && past.length ? <Text style={{ fontWeight: '900', color: C.sub, fontSize: F.small, letterSpacing: 1, marginTop: S.sm }}>PAST EVENTS</Text> : null}
          <Card onPress={() => router.push({ pathname: '/gm/[gid]/event', params: { gid, id: String(e.id) } })} accessibilityLabel={`Edit ${e.title}`} style={e.past ? { opacity: 0.7 } : undefined}>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {e.status !== 'live' ? <Tag label={e.status === 'draft' ? 'DRAFT' : e.status.toUpperCase()} kind={e.status === 'hidden' ? 'red' : 'line'} /> : null}
              <Tag label={e.entry === 'ticketed' ? 'TICKETED' : 'FREE'} kind={e.entry === 'ticketed' ? 'black' : 'line'} />
            </View>
            <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{e.title}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>
              {e.when} · {e.place || e.town}
            </Text>
            <Text style={{ fontSize: F.small, color: C.text }}>
              {e.going} going · {e.maybe} maybe{e.entry === 'ticketed' ? ` · ${e.sold} tickets sold` : ''}
            </Text>
            {e.reason ? <Text style={{ fontSize: F.small, color: C.red }}>{e.reason}</Text> : null}
          </Card>
        </React.Fragment>
      ))}
    </Screen>
  );
}
