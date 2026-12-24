import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Btn, ErrorBox, Field, FormError, Icon, Loading, Note, Screen, Section, Toggle } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Pick = { name: string; url: string; note: string };
type Res = { pub: string; agree: boolean; slots: Record<string, string>; picks: Pick[]; adstxt: string; listed: boolean; reggie: boolean };

const SLOTS = [
  { key: 'middle', label: 'Middle of blog posts' },
  { key: 'end', label: 'End of blog posts' },
  { key: 'side', label: 'Beside the group page' },
  { key: 'feed', label: 'Between posts in the feed' },
];

export default function GmAds() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, reload } = useLoad<Res>(() => api.get(`groups/manage/${gid}/ads`), [gid]);
  const [pub, setPub] = useState('');
  const [slots, setSlots] = useState<Record<string, string>>({});
  const [picks, setPicks] = useState<Pick[]>([]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!data) return;
    setPub(data.pub);
    setSlots(data.slots || {});
    setPicks(data.picks || []);
    setAgree(!!data.agree);
  }, [data]);

  if (loading && !data) return <Screen back title="Ads & recommended products"><Loading /></Screen>;
  if (error || !data) return <Screen back title="Ads & recommended products"><ErrorBox message={error || 'Not found.'} onRetry={reload} /></Screen>;

  const save = async () => {
    setErr('');
    setBusy(true);
    try {
      await api.post(`groups/manage/${gid}/ads`, { pub, slots, picks: picks.filter((p) => p.name.trim() || p.url.trim()), agree: agree ? 1 : 0 });
      Alert.alert('Saved', 'Your ad settings have been saved.');
      reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const pset = (i: number, k: keyof Pick, v: string) => setPicks(picks.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

  return (
    <Screen back title="Ads & recommended products" footer={<Btn icon="check" label="Save" busy={busy} onPress={save} />}>
      <Text style={{ fontSize: F.body, color: C.text }}>Earn from your group's blog and page on the website. The top spot is always Reggie's; the rest are yours. Ads can't be pasted into posts, only placed in these spots.</Text>
      <Section title="Google AdSense (website)">
        <Field label="Publisher ID" optional value={pub} onChangeText={setPub} autoCapitalize="none" autoCorrect={false} placeholder="ca-pub-1234567890123456" />
        {SLOTS.map((s) => (
          <Field key={s.key} label={`Ad slot: ${s.label}`} optional value={slots[s.key] ?? ''} onChangeText={(v) => setSlots({ ...slots, [s.key]: v })} keyboardType="number-pad" maxLength={12} />
        ))}
        {data.adstxt ? <Text style={{ fontSize: F.small, color: C.sub }}>Add Reggie's site to your AdSense account and check ads.txt at {data.adstxt}.</Text> : null}
      </Section>
      <Section title="Recommended products (affiliate links)">
        {picks.map((p, i) => (
          <View key={i} style={{ gap: S.sm, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '900', color: C.text }}>Product {i + 1}</Text>
              <Pressable onPress={() => setPicks(picks.filter((_, j) => j !== i))} accessibilityRole="button" accessibilityLabel={`Remove product ${i + 1}`} hitSlop={8}>
                <Icon name="trash-2" size={18} color={C.sub} />
              </Pressable>
            </View>
            <Field label="Name" value={p.name} onChangeText={(v) => pset(i, 'name', v)} maxLength={80} />
            <Field label="Link" value={p.url} onChangeText={(v) => pset(i, 'url', v)} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://" />
            <Field label="Why you recommend it" optional value={p.note} onChangeText={(v) => pset(i, 'note', v)} maxLength={120} />
          </View>
        ))}
        {picks.length < 4 ? <Btn kind="line" icon="plus" label="Add a product" onPress={() => setPicks([...picks, { name: '', url: '', note: '' }])} /> : null}
      </Section>
      <Toggle label="I'll follow Google's AdSense rules and the Reggie community rules." value={agree} onChange={setAgree} />
      <FormError message={err} />
      <Note>These show on the website. In the app, free groups show ads from Reggie.</Note>
    </Screen>
  );
}
