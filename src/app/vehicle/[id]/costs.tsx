import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { BarChart } from '../../../components/BarChart';
import { Card, ErrorBox, Loading, Screen, Section, Stat } from '../../../components/ui';
import { api } from '../../../lib/api';
import { km, money, monthShort } from '../../../lib/format';
import { C, F, S } from '../../../lib/theme';
import type { Stats } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

export default function Costs() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: st, error, loading, reload, refreshing, pull } = useLoad(() => api.get<Stats>(`vehicles/${id}/stats`), [id]);
  const year = st ? st.monthly.reduce((n, m) => n + m.spend, 0) : 0;
  const share = st && st.total_spend > 0 ? Math.round((st.fuel_spend / st.total_spend) * 100) : 0;

  return (
    <Screen title="Running costs" back refreshing={refreshing} onRefresh={pull}>
      {loading && !st ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {st ? (
        <>
          <Card>
            <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>Spent in the last 12 months</Text>
            <Text style={{ fontSize: 34, fontWeight: '900', color: C.text }}>{money(year, false)}</Text>
            <BarChart accessibilityLabel={`Spending each month for the last 12 months, ${money(year, false)} in total`} points={st.monthly.map((m) => ({ label: monthShort(m.month).slice(0, 1), value: m.spend }))} format={(n) => money(n, false)} />
          </Card>

          <Section title="All time">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
              <Stat label="Total" value={money(st.total_spend, false)} />
              <Stat label="Cost per km" value={st.cost_per_km ? `$${st.cost_per_km.toFixed(2)}` : ''} sub={st.km_tracked ? `over ${km(st.km_tracked)}` : 'Add odometer readings'} />
              <Stat label="Servicing" value={money(st.service_spend, false)} sub={`${st.service_count} entr${st.service_count === 1 ? 'y' : 'ies'}`} />
              <Stat label="Fuel" value={money(st.fuel_spend, false)} sub={st.total_spend ? `${share}% of the total` : undefined} />
              <Stat label="Between services" value={st.avg_service_days ? `${st.avg_service_days} days` : ''} sub="on average" />
              <Stat label="Fuel economy" value={st.l_per_100km ? `${st.l_per_100km} L/100km` : ''} />
            </View>
          </Section>

          {st.total_spend > 0 ? (
            <Section title="Where the money goes">
              <View style={{ flexDirection: 'row', height: 28 }}>
                {share > 0 ? (
                  <View style={{ flex: share, backgroundColor: C.red, justifyContent: 'center', paddingHorizontal: 8 }}>
                    {share >= 20 ? <Text style={{ color: C.white, fontSize: 12, fontWeight: '800' }}>Fuel {share}%</Text> : null}
                  </View>
                ) : null}
                {share < 100 ? (
                  <View style={{ flex: 100 - share, backgroundColor: C.black, justifyContent: 'center', paddingHorizontal: 8 }}>
                    {100 - share >= 20 ? <Text style={{ color: C.white, fontSize: 12, fontWeight: '800' }}>Servicing {100 - share}%</Text> : null}
                  </View>
                ) : null}
              </View>
            </Section>
          ) : null}
          <Text style={{ fontSize: F.small, color: C.sub }}>Worked out from your logbook and fuel entries.</Text>
        </>
      ) : null}
    </Screen>
  );
}
