import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Btn, Empty, ErrorBox, Icon, IconName, Loading, Note, Plate, Screen, Section, Stat } from '../../../components/ui';
import { api } from '../../../lib/api';
import { carName, day, daysUntil, km, money } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import type { Stats, Vehicle } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

export default function Car() {
  const { id, added } = useLocalSearchParams<{ id: string; added?: string }>();
  const { refreshMe } = useSession();
  const { data, error, loading, refreshing, pull, reload } = useLoad(async () => {
    const [m, stats] = await Promise.all([refreshMe(), api.get<Stats>(`vehicles/${id}/stats`).catch(() => null)]);
    const v = m?.vehicles.find((x) => String(x.id) === id) ?? null;
    return { v, stats };
  }, [id]);

  const v = data?.v as Vehicle | null | undefined;
  const st = data?.stats;
  const go = (p: string) => router.push({ pathname: `/vehicle/[id]/${p}` as any, params: { id } });

  if (!loading && data && !v)
    return (
      <Screen title="My car" back>
        <Empty title="Car not found" body="It may have been removed." />
      </Screen>
    );

  const actions: { key: string; icon: IconName; label: string; badge?: number; red?: boolean }[] = v
    ? [
        { key: 'logbook', icon: 'book-open', label: 'Logbook', badge: v.pending_logs },
        { key: 'fuel', icon: 'droplet', label: 'Fuel' },
        { key: 'reminders', icon: 'bell', label: 'Reminders' },
        { key: 'costs', icon: 'bar-chart-2', label: 'Costs' },
        { key: 'sell', icon: 'tag', label: 'Sell' },
        { key: 'stolen', icon: 'alert-triangle', label: v.stolen ? 'Stolen report' : 'Report stolen', red: true },
        { key: 'workshops', icon: 'tool', label: 'Workshops', badge: v.mech_requests },
        { key: 'edit', icon: 'edit-2', label: 'Edit' },
      ]
    : [];

  return (
    <Screen title="My car" back pad={false} refreshing={refreshing} onRefresh={pull}>
      {loading && !data ? <Loading /> : null}
      {error ? (
        <View style={{ padding: S.lg }}>
          <ErrorBox message={error} onRetry={reload} />
        </View>
      ) : null}
      {v ? (
        <>
          <View style={s.hero}>
            {v.photo ? <Image source={{ uri: v.photo }} style={StyleSheet.absoluteFill} accessibilityLabel="Photo of your car" /> : <Icon name="truck" size={56} color={C.black3} />}
            <View style={s.heroShade} />
            <View style={s.heroText}>
              <Plate rego={v.rego} state={v.state} onDark />
              <Text style={s.heroName}>{carName(v) || 'My car'}</Text>
              {v.colour ? <Text style={{ color: '#E0E0E0', fontSize: F.small }}>{v.colour}</Text> : null}
            </View>
          </View>

          <View style={{ padding: S.lg, gap: S.lg }}>
            {added ? <Note kind="ok" title="Added to your garage">People who look up this plate can now message you about it.</Note> : null}
            {v.stolen ? (
              <Note kind="warn" title="Reported stolen">
                <Text style={{ fontSize: F.small, color: C.text }}>People who look up this plate are told not to approach the car and to contact police.</Text>
                <Btn small kind="black" label="See the report" onPress={() => go('stolen')} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
              </Note>
            ) : null}
            {v.status === 'rejected' ? (
              <Note kind="warn" title="This plate was confirmed to another member">If you think that's wrong, reply to our email or contact us.</Note>
            ) : v.proof_required && v.verification !== 'pending' ? (
              <Note kind="warn" title="Please show you own this car">
                <Text style={{ fontSize: F.small, color: C.text }}>
                  Someone else has registered the same plate. Upload your latest rego renewal so we can sort it out.{v.review_note ? ` Our note: ${v.review_note}` : ''}
                </Text>
                <Btn small kind="black" label="Upload rego renewal" onPress={() => go('verify')} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
              </Note>
            ) : v.verification === 'pending' ? (
              <Note title="Proof being checked">Thanks. Our team usually checks rego renewals within a day.</Note>
            ) : null}
            {v.unread ? (
              <Note title={`${v.unread} new message${v.unread === 1 ? '' : 's'} about this car`}>
                <Btn small kind="black" label="Read them" onPress={() => router.push('/messages')} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
              </Note>
            ) : null}

            <View style={s.grid}>
              {actions.map((a) => (
                <Pressable key={a.key} accessibilityRole="button" accessibilityLabel={a.label + (a.badge ? `, ${a.badge} to review` : '')} onPress={() => go(a.key)} style={({ pressed }) => [s.tile, pressed && { backgroundColor: C.hover }]}>
                  <Icon name={a.icon} size={24} color={a.red ? C.red : C.text} />
                  <Text style={[s.tileText, a.red && { color: C.red }]}>{a.label}</Text>
                  {a.badge ? (
                    <View style={{ position: 'absolute', top: 6, right: 6 }}>
                      <Badge n={a.badge} />
                    </View>
                  ) : null}
                </Pressable>
              ))}
            </View>

            {st ? (
              <Section title="At a glance">
                <View style={s.stats}>
                  <Stat label="Odometer" value={st.latest_odometer ? km(st.latest_odometer) : ''} />
                  <Stat label="Spent so far" value={money(st.total_spend, false)} />
                  <Stat label="Fuel economy" value={st.l_per_100km ? `${st.l_per_100km} L/100km` : ''} />
                  <Stat label="Services" value={String(st.service_count)} />
                </View>
              </Section>
            ) : null}

            <Section title="Coming up" right={<Btn small kind="ghost" label="All reminders" onPress={() => go('reminders')} />}>
              {st?.upcoming?.length ? (
                <View>
                  {st.upcoming.map((r, i) => {
                    const d = daysUntil(r.due_date);
                    return (
                      <View key={i} style={s.up}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontWeight: '800', fontSize: F.body, color: C.text }}>{r.title}</Text>
                          <Text style={{ fontSize: F.small, color: C.sub }}>{[r.due_date ? day(r.due_date) : '', r.due_odometer ? 'at ' + km(r.due_odometer) : ''].filter(Boolean).join(' or ')}</Text>
                        </View>
                        {d !== null ? <Text style={{ fontSize: F.small, fontWeight: '900', color: d < 0 ? C.red : d <= 30 ? C.red : C.sub }}>{d < 0 ? `${-d} days overdue` : d === 0 ? 'Today' : `In ${d} days`}</Text> : null}
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Btn kind="line" icon="plus" label="Add a reminder (rego, service, insurance…)" onPress={() => go('reminders')} />
              )}
            </Section>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { height: 230, backgroundColor: C.black2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  heroShade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' },
  heroText: { position: 'absolute', left: S.lg, right: S.lg, bottom: S.lg, gap: 6 },
  heroName: { color: C.white, fontSize: F.title, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1.5, borderLeftWidth: 1.5, borderColor: C.line },
  tile: { width: '25%', aspectRatio: 1, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', gap: 6, borderRightWidth: 1.5, borderBottomWidth: 1.5, borderColor: C.line },
  tileText: { fontSize: 12, fontWeight: '800', color: C.text, textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  up: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, padding: S.md, borderBottomWidth: 1, borderBottomColor: C.line },
});
