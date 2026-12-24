import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Share, Text, View } from 'react-native';
import { Btn, ErrorBox, Field, Icon, Loading, Note, Screen, Section, Toggle } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { money, type RoadmapStep } from '../../lib/owner';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

/** One roadmap step: tick its checklist, add notes. Saves the whole roadmap, as the website does. */
export default function Step() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const rm = useLoad<{ tasks: RoadmapStep[] }>(() => api.get('biz/roadmap'), []);
  const [t, setT] = useState<RoadmapStep | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (rm.data && !t) setT(rm.data.tasks.find((x) => x.id === id) ?? null);
  }, [rm.data, t, id]);

  if (rm.loading && !rm.data) return <Screen back title="Step"><Loading /></Screen>;
  if (rm.error || !rm.data) return <Screen back title="Step"><ErrorBox message={rm.error || 'Could not load.'} onRetry={rm.reload} /></Screen>;
  if (!t) return <Screen back title="Step"><Note kind="warn">That step was not found.</Note></Screen>;

  const change = (x: Partial<RoadmapStep>) => {
    setT({ ...t, ...x });
    setDirty(true);
  };
  const save = async () => {
    setBusy(true);
    try {
      // Fresh copy first, so changes made on the website meanwhile are kept.
      const cur = await api.get<{ tasks: RoadmapStep[] }>('biz/roadmap');
      const tasks = cur.tasks.map((x) => (x.id === t.id ? { ...x, items: t.items, done: t.done, notes: t.notes } : x));
      const r = await api.post<{ tasks: RoadmapStep[] }>('biz/roadmap', { tasks });
      setT(r.tasks.find((x) => x.id === t.id) ?? t);
      setDirty(false);
    } catch (e) {
      Alert.alert('Not saved', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Roadmap step" footer={dirty ? <Btn icon="check" label="Save" busy={busy} onPress={save} /> : undefined}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.text }}>{t.title}</Text>
      {t.account ? <Text style={{ fontSize: F.small, color: C.sub }}>Where: {t.account}</Text> : null}
      {t.details ? <Text style={{ fontSize: F.body, color: C.text, lineHeight: 23 }}>{t.details}</Text> : null}
      {t.payment ? (
        <Note title={`Cost: ${money(t.payment.amount)}`}>
          {t.payment.description || t.payment.category} · paid from {t.payment.paid_by === 'personal' ? 'your own money' : 'the company'}
        </Note>
      ) : null}

      {t.items.length ? (
        <Section title="Checklist">
          <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line }}>
            {t.items.map((it, i) => (
              <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: it.done }} onPress={() => change({ items: t.items.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} style={({ pressed }) => ({ flexDirection: 'row', gap: S.md, padding: S.md, borderTopWidth: i ? 1 : 0, borderColor: C.line, backgroundColor: pressed ? C.hover : C.white })}>
                <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: it.done ? C.red : 'transparent', borderWidth: 2, borderColor: it.done ? C.red : C.field }}>
                  {it.done ? <Icon name="check" size={14} color={C.white} /> : null}
                </View>
                <Text style={{ flex: 1, color: it.done ? C.sub : C.text, textDecorationLine: it.done ? 'line-through' : 'none' }}>{it.text}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={{ fontSize: F.small, color: C.sub }}>The step is done when every item is ticked.</Text>
        </Section>
      ) : (
        <Toggle label="This step is done" value={t.done} onChange={(v) => change({ done: v })} />
      )}

      {t.snippets?.length ? (
        <Section title="Ready-to-use wording">
          {t.snippets.map((sn, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: C.line, backgroundColor: C.white, padding: S.md, gap: S.sm }}>
              <Text style={{ fontSize: 12, fontWeight: '900', color: C.sub }}>{sn.label?.toUpperCase()}</Text>
              <Text selectable style={{ color: C.text }}>{sn.text}</Text>
              <Btn small kind="line" icon="share" label="Copy or share" onPress={() => Share.share({ message: sn.text })} />
            </View>
          ))}
        </Section>
      ) : null}

      <Field label="Notes" optional value={t.notes} onChangeText={(v) => change({ notes: v })} multiline style={{ minHeight: 110, textAlignVertical: 'top' }} />
      {t.files.length ? <Text style={{ fontSize: F.small, color: C.sub }}>{t.files.length} document{t.files.length === 1 ? '' : 's'} attached — open them on the website (Owner Dashboard → Roadmap).</Text> : null}
    </Screen>
  );
}
