import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Btn, Chips, Empty, ErrorBox, Field, Loading, Screen, Section, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { dateLabel, hm, monthLabel, splitIso, timeLabel, type Timesheet } from '../../lib/owner';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

export default function TimesheetScreen() {
  const [fy, setFy] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const ts = useLoad<Timesheet>(() => api.get('biz/time', fy ? { fy } : undefined), [fy]);
  useFocusEffect(
    useCallback(() => {
      ts.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const open = ts.data?.open;
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, [open]);

  if (ts.loading && !ts.data) return <Screen back title="Timesheet"><Loading /></Screen>;
  if (ts.error || !ts.data) return <Screen back title="Timesheet"><ErrorBox message={ts.error || 'Could not load.'} onRetry={ts.reload} /></Screen>;
  const d = ts.data;

  const clock = async (action: 'in' | 'out') => {
    setBusy(true);
    try {
      const r = await api.post<{ message: string }>('biz/time/clock', { action, note });
      setNote('');
      ts.reload();
      if (action === 'out') Alert.alert('Clocked out', r.message);
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const running = open ? Math.max(0, Math.round((now - new Date(open.start).getTime()) / 60000)) : 0;
  const months = d.months.filter((m) => m.hours > 0);

  return (
    <Screen back title="Timesheet" refreshing={ts.refreshing} onRefresh={ts.pull}>
      <View style={{ backgroundColor: open ? C.text : C.white, borderWidth: 1.5, borderColor: open ? C.text : C.line, padding: S.lg, gap: S.md }}>
        <Text style={{ fontSize: 12, fontWeight: '900', letterSpacing: 1, color: open ? C.red : C.sub }}>{open ? 'CLOCKED IN' : 'NOT CLOCKED IN'}</Text>
        {open ? (
          <>
            <Text style={{ fontSize: 40, fontWeight: '900', color: C.white }}>{hm(running)}</Text>
            <Text style={{ color: '#ccc' }}>Since {timeLabel(open.start)}{open.note ? ` · ${open.note}` : ''}</Text>
          </>
        ) : null}
        <Field label={open ? 'What did you work on?' : 'What are you working on?'} optional value={note} onChangeText={setNote} maxLength={255} placeholder="e.g. Testing the app" />
        <Btn icon={open ? 'square' : 'play'} label={open ? 'Clock out' : 'Clock in'} kind={open ? 'red' : 'black'} busy={busy} onPress={() => clock(open ? 'out' : 'in')} />
      </View>

      {d.years.length > 1 ? <Chips label="Financial year" options={d.years.map((y) => ({ value: String(y.fy), label: y.label }))} value={[String(d.fy)]} onChange={(v) => v[0] && setFy(v[0])} /> : null}
      <Section title={`${d.label} · ${d.total} hours`}>
        {months.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
            {months.map((m) => (
              <View key={m.month} style={{ borderWidth: 1, borderColor: C.line, backgroundColor: C.white, paddingVertical: 6, paddingHorizontal: 10 }}>
                <Text style={{ fontSize: 12, color: C.sub }}>{monthLabel(m.month)}</Text>
                <Text style={{ fontWeight: '900', color: C.text }}>{m.hours} h</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Section>

      <Section title="Sessions" right={<Btn small kind="line" icon="plus" label="Add missed time" onPress={() => router.push('/owner/session')} />}>
        {d.sessions.length ? (
          <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line }}>
            {d.sessions.map((x, i) => (
              <Pressable key={x.id} disabled={!x.end} accessibilityRole="button" accessibilityHint="Correct this session" onPress={() => router.push({ pathname: '/owner/session', params: { id: String(x.id), start: x.start, end: x.end ?? '', note: x.note } })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, padding: S.md, borderTopWidth: i ? 1 : 0, borderColor: C.line, backgroundColor: pressed ? C.hover : C.white })}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontWeight: '800', color: C.text }}>
                    {dateLabel(splitIso(x.start).date)} · {timeLabel(x.start)}–{x.end ? timeLabel(x.end) : 'now'}
                  </Text>
                  {x.note ? <Text style={{ fontSize: F.small, color: C.sub }} numberOfLines={1}>{x.note}</Text> : null}
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {x.source === 'manual' ? <Tag label="Entered later" /> : null}
                    {x.edited ? <Tag label="Corrected" /> : null}
                  </View>
                </View>
                <Text style={{ fontWeight: '900', color: C.text }}>{x.end ? hm(x.minutes) : 'Running'}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Empty icon="clock" title="No time recorded" body="Clock in when you start working on Reggie, and out when you stop." />
        )}
      </Section>
    </Screen>
  );
}
