import { router, useFocusEffect } from 'expo-router';
import React, { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ErrorBox, Icon, Loading, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import type { RoadmapStep } from '../../lib/owner';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

export default function Roadmap() {
  const rm = useLoad<{ tasks: RoadmapStep[] }>(() => api.get('biz/roadmap'), []);
  useFocusEffect(
    useCallback(() => {
      rm.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  if (rm.loading && !rm.data) return <Screen back title="Launch roadmap"><Loading /></Screen>;
  if (rm.error || !rm.data) return <Screen back title="Launch roadmap"><ErrorBox message={rm.error || 'Could not load.'} onRetry={rm.reload} /></Screen>;
  const tasks = rm.data.tasks;
  const done = tasks.filter((t) => t.done).length;
  const next = tasks.findIndex((t) => !t.done);

  return (
    <Screen back title="Launch roadmap" refreshing={rm.refreshing} onRefresh={rm.pull}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>
          {done} of {tasks.length} steps done
        </Text>
        <View style={{ height: 8, backgroundColor: C.line }}>
          <View style={{ height: 8, width: `${tasks.length ? (done / tasks.length) * 100 : 0}%`, backgroundColor: C.red }} />
        </View>
      </View>
      <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line }}>
        {tasks.map((t, i) => {
          const n = t.items.length;
          const ticked = t.items.filter((x) => x.done).length;
          return (
            <Pressable key={t.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/owner/step', params: { id: t.id } })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, padding: S.md, borderTopWidth: i ? 1 : 0, borderColor: C.line, backgroundColor: pressed ? C.hover : i === next ? '#fff5f5' : C.white })}>
              <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: t.done ? C.red : 'transparent', borderWidth: 2, borderColor: t.done ? C.red : C.field }}>
                {t.done ? <Icon name="check" size={16} color={C.white} /> : <Text style={{ fontWeight: '900', color: C.sub, fontSize: 12 }}>{i + 1}</Text>}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontWeight: '800', color: t.done ? C.sub : C.text }}>{t.title}</Text>
                <Text style={{ fontSize: F.small, color: C.sub }}>
                  {i === next ? 'NEXT · ' : ''}
                  {n ? `${ticked}/${n} ticked` : t.done ? `Done ${t.done_at}` : 'Not done'}
                  {t.payment ? ` · $${t.payment.amount}` : ''}
                </Text>
              </View>
              <Icon name="chevron-right" size={18} color={C.sub} />
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
