import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { EventRow } from '../../components/EventRow';
import { GroupRow } from '../../components/GroupRow';
import { Btn, Empty, ErrorBox, Icon, Screen, Section, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import type { EventCard, GroupCard } from '../../lib/types';

type ERes = { items: EventCard[]; total: number; page: number; pages: number; types: Record<string, string>; states: Record<string, string> | string[] };

const WHEN = [
  { value: 'month', label: 'Next 4 weeks' },
  { value: 'weekend', label: 'This weekend' },
  { value: '3m', label: 'Next 3 months' },
  { value: 'any', label: 'Any time' },
];
const PRICE = [
  { value: '', label: 'Free and ticketed' },
  { value: 'free', label: 'Free only' },
  { value: 'ticketed', label: 'Ticketed only' },
];

export default function Events() {
  const [tab, setTab] = useState<'events' | 'groups'>('events');
  return (
    <Screen title="Events & groups" pad={false}>
      <View style={st.seg} accessibilityRole="tablist">
        {(['events', 'groups'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={[st.segBtn, tab === k && st.segOn]}>
            <Text style={[st.segText, tab === k && { color: C.white }]}>{k === 'events' ? 'Events' : 'Groups'}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ paddingHorizontal: S.lg, gap: S.md, paddingBottom: S.xl }}>{tab === 'events' ? <EventsList /> : <GroupsList />}</View>
    </Screen>
  );
}

function EventsList() {
  const { user, me } = useSession();
  const [q, setQ] = useState('');
  const [when, setWhen] = useState('month');
  const [type, setType] = useState('');
  const [state, setState] = useState(me?.vehicles?.[0]?.state || '');
  const [price, setPrice] = useState('');
  const [mine, setMine] = useState(false);
  const [filters, setFilters] = useState(false);
  const [data, setData] = useState<ERes | null>(null);
  const [items, setItems] = useState<EventCard[]>([]);
  const [busy, setBusy] = useState(true);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');

  const load = async (page = 1) => {
    if (page === 1) setBusy(true);
    else setMore(true);
    try {
      const r = await api.get<ERes>('groups/events', { q, when, type, state, price, mine: mine ? 1 : '', page });
      setData(r);
      setItems(page === 1 ? r.items : [...items, ...r.items]);
      setErr('');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
      setMore(false);
    }
  };
  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [when, type, state, price, mine]);

  const stateOpts = Array.isArray(data?.states) ? (data?.states as string[]).map((s) => ({ value: s, label: s })) : Object.entries((data?.states as Record<string, string>) ?? {}).map(([value, label]) => ({ value, label }));

  return (
    <>
      <View style={st.search}>
        <Icon name="search" color={C.sub} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search events" placeholderTextColor={C.faint} returnKeyType="search" onSubmitEditing={() => load(1)} style={st.input} accessibilityLabel="Search events" />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {user ? <Chip label="My events" on={mine} onPress={() => setMine(!mine)} /> : null}
        {WHEN.map((w) => (
          <Chip key={w.value} label={w.label} on={when === w.value} onPress={() => setWhen(w.value)} />
        ))}
      </ScrollView>
      <Btn small kind={filters ? 'black' : 'line'} icon="sliders" label="More filters" onPress={() => setFilters(!filters)} style={{ alignSelf: 'flex-start' }} />
      {filters ? (
        <View style={{ gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md }}>
          <Select label="Type" value={type} options={[{ value: '', label: 'All types' }, ...Object.entries(data?.types ?? {}).map(([value, label]) => ({ value, label }))]} onChange={setType} />
          <Select label="State" value={state} options={[{ value: '', label: 'All of Australia' }, ...stateOpts]} onChange={setState} />
          <Select label="Entry" value={price} options={PRICE} onChange={setPrice} />
        </View>
      ) : null}
      {err ? <ErrorBox message={err} onRetry={() => load(1)} /> : null}
      {busy ? <ActivityIndicator color={C.red} style={{ marginTop: S.xl }} /> : null}
      {!busy && data && !items.length ? <Empty icon="calendar" title="No events found" body={mine ? 'Events you say you\'re going to show here.' : 'Try a longer time or another state.'} /> : null}
      {!busy ? items.map((e) => <EventRow key={e.id} e={e} />) : null}
      {!busy && data && data.page < data.pages ? <Btn kind="line" label="Show more events" busy={more} onPress={() => load(data.page + 1)} /> : null}
    </>
  );
}

function GroupsList() {
  const { user } = useSession();
  const [q, setQ] = useState('');
  const [mine, setMine] = useState<GroupCard[]>([]);
  const [all, setAll] = useState<GroupCard[] | null>(null);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState('');
  const load = async () => {
    setBusy(true);
    try {
      const [a, m] = await Promise.all([api.get<{ items: GroupCard[] }>('groups/list', { q }), user && !q ? api.get<{ items: GroupCard[] }>('groups/mine').catch(() => ({ items: [] })) : Promise.resolve({ items: [] as GroupCard[] })]);
      setAll(a.items);
      setMine(m.items);
      setErr('');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.username]);
  const mineIds = new Set(mine.map((g) => g.id));
  return (
    <>
      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <View style={[st.search, { flex: 1 }]}>
          <Icon name="search" color={C.sub} />
          <TextInput value={q} onChangeText={setQ} placeholder="Club name or town" placeholderTextColor={C.faint} returnKeyType="search" onSubmitEditing={load} style={st.input} accessibilityLabel="Search groups" />
        </View>
        <Btn label="Search" onPress={load} />
      </View>
      {err ? <ErrorBox message={err} onRetry={load} /> : null}
      {busy ? <ActivityIndicator color={C.red} style={{ marginTop: S.xl }} /> : null}
      {!busy && mine.length ? (
        <Section title="My groups">
          {mine.map((g) => (
            <GroupRow key={g.id} g={g} />
          ))}
        </Section>
      ) : null}
      {!busy && all ? (
        <Section title={q ? 'Results' : 'Find a group'}>
          {all.filter((g) => !mineIds.has(g.id)).length ? (
            all.filter((g) => !mineIds.has(g.id)).map((g) => <GroupRow key={g.id} g={g} />)
          ) : (
            <Empty icon="users" title="No groups found" body="Try another name or town." />
          )}
        </Section>
      ) : null}
      <Btn kind="black" icon="plus" label="Start a group" onPress={() => router.push('/group/new')} />
      <Text style={{ fontSize: F.small, color: C.sub }}>Run a car, bike or 4WD club? Start your group on Reggie Alerts. It's free.</Text>
    </>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => [st.chip, pressed && !on && { backgroundColor: C.hover }, on && { backgroundColor: C.red, borderColor: C.red }]}>
      <Text style={{ fontSize: F.small, fontWeight: '800', color: on ? C.white : C.text }}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  seg: { flexDirection: 'row', margin: S.lg, borderWidth: 2, borderColor: C.black },
  segBtn: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
  segOn: { backgroundColor: C.black },
  segText: { fontSize: F.body, fontWeight: '900', color: C.text },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.field, paddingHorizontal: 12, minHeight: 50 },
  input: { flex: 1, fontSize: F.body, color: C.text, minHeight: 48 },
  chip: { borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, paddingHorizontal: 12, minHeight: 38, justifyContent: 'center' },
});
