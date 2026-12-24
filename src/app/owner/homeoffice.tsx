import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Chips, ErrorBox, Field, Loading, Note, Screen, Section, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { dateLabel, money, monthLabel, type HomeOffice } from '../../lib/owner';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

export default function HomeOfficeScreen() {
  const [fy, setFy] = useState('');
  const ho = useLoad<HomeOffice>(() => api.get('biz/homeoffice', fy ? { fy } : undefined), [fy]);
  const [s, setS] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState('');
  useFocusEffect(
    useCallback(() => {
      ho.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  useEffect(() => {
    if (!ho.data) return;
    const x = ho.data.settings;
    setS({ method: x.method, rate: String(x.rate), pct_electricity: String(x.pct_electricity), pct_internet: String(x.pct_internet), pct_phone: String(x.pct_phone) });
  }, [ho.data]);

  if (ho.loading && !ho.data) return <Screen back title="Home office"><Loading /></Screen>;
  if (ho.error || !ho.data || !s) return <Screen back title="Home office"><ErrorBox message={ho.error || 'Could not load.'} onRetry={ho.reload} /></Screen>;
  const d = ho.data;
  const thisFy = d.fy;
  const years = [thisFy, thisFy - 1].map((y) => ({ value: String(y), label: `FY ${y - 1}-${String(y).slice(2)}` }));

  const saveSettings = async () => {
    setBusy('settings');
    try {
      const r = await api.post<{ message: string }>('biz/homeoffice/settings', { fy: d.fy, ...s });
      Alert.alert('Saved', r.message);
      ho.reload();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const claim = async (month: string) => {
    setBusy(month);
    try {
      const r = await api.post<{ message: string }>('biz/homeoffice/claim', { month });
      Alert.alert('Claimed', r.message);
      ho.reload();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const set = (k: string) => (v: string) => setS({ ...s, [k]: v });

  return (
    <Screen back title="Home office" refreshing={ho.refreshing} onRefresh={ho.pull}>
      <Chips label="Financial year" options={years} value={[String(d.fy)]} onChange={(v) => v[0] && setFy(v[0])} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm }}>
        <Text style={{ fontSize: 28, fontWeight: '900', color: C.text }}>{money(d.total)}</Text>
        <Text style={{ color: C.sub }}>claimed in {d.label}</Text>
      </View>

      <Section title="How you claim this year">
        <Chips
          options={[
            { value: 'fixed', label: 'Fixed rate (per hour)' },
            { value: 'actual', label: 'Actual cost (bills)' },
          ]}
          value={[s.method]}
          onChange={(v) => v[0] && set('method')(v[0])}
        />
        {s.method === 'fixed' ? <Field label="Rate per hour ($)" value={s.rate} onChangeText={set('rate')} keyboardType="decimal-pad" hint="The ATO fixed rate for this year. Check with your accountant." /> : null}
        {s.method === 'actual' ? (
          <>
            <Field label="Electricity — business use %" value={s.pct_electricity} onChangeText={set('pct_electricity')} keyboardType="decimal-pad" />
            <Field label="Internet — business use %" value={s.pct_internet} onChangeText={set('pct_internet')} keyboardType="decimal-pad" />
            <Field label="Phone — business use %" value={s.pct_phone} onChangeText={set('pct_phone')} keyboardType="decimal-pad" hint="From your 4-week diary. Upload the diary on the website (Owner Dashboard → Books → Home office)." />
          </>
        ) : null}
        {!s.method ? <Note>Choose one method for the whole financial year. Ask your accountant which suits you.</Note> : null}
        <Btn kind="black" label="Save settings" busy={busy === 'settings'} onPress={saveSettings} />
      </Section>

      {d.settings.method === 'fixed' ? (
        <Section title="Claim by month">
          <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line }}>
            {d.months.map((m, i) => (
              <View key={m.month} style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, padding: S.md, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontWeight: '800', color: C.text }}>{monthLabel(m.month)}</Text>
                  <Text style={{ fontSize: F.small, color: C.sub }}>
                    {m.hours} h in timesheet{m.claim ? ` · claimed ${money(m.claim.amount)}` : ''}
                  </Text>
                  {m.changed ? <Tag label="Hours changed since claim" kind="red" /> : null}
                </View>
                {m.claim ? <Tag label="Claimed" kind="black" /> : m.complete && m.hours > 0 ? <Btn small label="Claim" busy={busy === m.month} onPress={() => claim(m.month)} /> : <Text style={{ fontSize: 12, color: C.faint }}>{m.complete ? 'No hours' : 'Not finished'}</Text>}
              </View>
            ))}
          </View>
          <Text style={{ fontSize: F.small, color: C.sub }}>To claim a month again after changing hours, delete its claim in Books first.</Text>
        </Section>
      ) : null}

      {d.settings.method === 'actual' ? (
        <Section title="Bills" right={<Btn small kind="line" icon="plus" label="Add bill" onPress={() => router.push({ pathname: '/owner/bill', params: { fy: String(d.fy) } })} />}>
          {d.bills.length ? (
            <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line }}>
              {d.bills.map((b, i) => (
                <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, padding: S.md, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '800', color: C.text }}>{b.kind}</Text>
                    <Text style={{ fontSize: F.small, color: C.sub }}>
                      {dateLabel(b.date)} · {money(b.total)} × {b.pct}%
                    </Text>
                  </View>
                  <Text style={{ fontWeight: '900', color: C.red }}>{money(b.amount)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ color: C.sub }}>No bills claimed yet this year.</Text>
          )}
        </Section>
      ) : null}
    </Screen>
  );
}
