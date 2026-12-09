import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Badge, Button, Empty, Loading, Notice, Row, Screen } from '../../../components/ui';
import { api } from '../../../lib/api';
import { cache } from '../../../lib/cache';
import { niceDate } from '../../../lib/helpers';
import { useLoad } from '../../../lib/useLoad';
import { colors, radius, space } from '../../../lib/theme';

/** A customer's logbook, as seen by a business: accepted history plus your own entries. */
export default function CustomerLogbook() {
  const { vid, rego } = useLocalSearchParams<{ vid: string; rego?: string }>();
  const { data, loading, error, reload, refresh, refreshing } = useLoad(() => api.get(`vehicles/${vid}/logs`), [vid]);
  const logs: any[] = data?.logs ?? [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: rego ? `Logbook: ${rego}` : 'Logbook' }} />
      <Button title="Add a service or repair" icon="add-circle" onPress={() => router.push({ pathname: '/vehicle/log-form', params: { vid: String(vid), biz: '1' } })} />
      {loading ? <Loading /> : null}
      {error ? <Notice text={error} onRetry={reload} /> : null}
      {!loading && !logs.length ? <Empty icon="document-text-outline" title="No entries yet" /> : null}
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: logs.length ? 1 : 0, borderColor: colors.line, marginTop: space.md }}>
        {logs.map((l) => (
          <Row
            key={String(l.id)}
            icon="document-text-outline"
            title={String(l.type || 'Service')}
            sub={[niceDate(l.date), l.by_mechanic ? l.author : 'Owner', l.odometer ? `${l.odometer} km` : ''].filter(Boolean).join(' · ')}
            right={l.status === 'pending' ? <Badge text="Waiting" kind="warn" /> : l.status === 'declined' ? <Badge text="Declined" kind="danger" /> : undefined}
            onPress={() => {
              cache.set(`log-${l.id}`, l);
              router.push({ pathname: '/log/[id]', params: { id: String(l.id), vid: String(vid), biz: '1' } });
            }}
          />
        ))}
      </View>
    </Screen>
  );
}
