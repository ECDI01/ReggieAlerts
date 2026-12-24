import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Btn, ErrorBox, Field, FormError, Loading, Note, Screen, Section, Select } from '../../../components/ui';
import { api, errorText, type Upload } from '../../../lib/api';
import { pickPhotos } from '../../../lib/files';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

const TYPES = [
  { value: 'club', label: 'Car club' },
  { value: '4wd', label: '4WD club' },
  { value: 'show', label: 'Show organiser' },
  { value: 'motorsport', label: 'Motorsport club' },
  { value: 'bike', label: 'Motorcycle club' },
  { value: 'dirt', label: 'Dirt bike club' },
  { value: 'other', label: 'Automotive group' },
];

export default function GmSettings() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { config } = useSession();
  const { data, error, loading, reload } = useLoad<{ group: any; perms: string[] }>(() => api.get(`groups/manage/${gid}`), [gid]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const [logo, setLogo] = useState<Upload | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const g = data?.group;
    if (g && !f)
      setF({
        name: g.name ?? '',
        gtype: g.gtype ?? 'club',
        town: g.town ?? '',
        state: g.state ?? 'QLD',
        about: g.about ?? '',
        rules: g.rules ?? '',
        perks: g.perks ?? '',
        access: g.access === 'private' ? 'private' : 'open',
        forum_read: g.forum_read === 'members' ? 'members' : 'anyone',
        membership: g.membership === 'paid' ? 'paid' : 'free',
        price: g.price_cents ? String(g.price_cents / 100) : '',
        period: g.period || 'year',
        abn: g.abn ?? '',
      });
  }, [data, f]);

  if (loading && !data) return <Screen back title="Group settings"><Loading /></Screen>;
  if (error || !data) return <Screen back title="Group settings"><ErrorBox message={error || 'Not found.'} onRetry={reload} /></Screen>;
  if (!f) return <Screen back title="Group settings"><Loading /></Screen>;
  const g = data.group;
  const plus = g.plan === 'plus';
  const set = (k: string) => (v: string) => setF({ ...f, [k]: v });

  const save = async () => {
    setErr('');
    setBusy(true);
    try {
      await api.form(`groups/manage/${gid}/settings`, f, logo ? [['logo', logo]] : []);
      Alert.alert('Saved', 'Your group settings have been updated.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const pick = async () => {
    const files = await pickPhotos(1);
    if (files.length) setLogo(files[0]);
  };
  const shown = logo ? logo.uri : g.logo_big || g.logo;

  return (
    <Screen back title="Group settings" footer={<Btn icon="check" label="Save settings" busy={busy} onPress={save} />}>
      <Section title="Logo">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <View style={{ width: 88, height: 88, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {shown ? <Image source={{ uri: shown }} style={{ width: 88, height: 88 }} /> : <Text style={{ color: C.white, fontSize: 34, fontWeight: '900' }}>{f.name.slice(0, 1)}</Text>}
          </View>
          <Btn small kind="line" icon="image" label={shown ? 'Change logo' : 'Add a logo'} onPress={pick} style={{ flex: 1 }} />
        </View>
      </Section>
      <Section title="About">
        <Field label="Group name" value={f.name} onChangeText={set('name')} maxLength={120} />
        <Select label="Kind of group" value={f.gtype} options={TYPES} onChange={set('gtype')} />
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={{ flex: 2 }}>
            <Field label="Town or city" value={f.town} onChangeText={set('town')} maxLength={80} />
          </View>
          <View style={{ flex: 1 }}>
            <Select label="State" value={f.state} options={config?.states ?? ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT']} onChange={set('state')} />
          </View>
        </View>
        <Field label="About the group" value={f.about} onChangeText={set('about')} multiline maxLength={1200} style={{ minHeight: 110, textAlignVertical: 'top' }} />
        <Field label="Group rules" optional value={f.rules} onChangeText={set('rules')} multiline maxLength={1200} style={{ minHeight: 90, textAlignVertical: 'top' }} hint="One per line" />
      </Section>
      <Section title="Who can join and read">
        <Select
          label="Joining"
          value={f.access}
          options={[
            { value: 'open', label: 'Open: anyone can join' },
            { value: 'private', label: 'Private: invite only' },
          ]}
          onChange={set('access')}
        />
        <Select
          label="Who can read posts"
          value={f.forum_read}
          options={[
            { value: 'anyone', label: 'Anyone' },
            { value: 'members', label: 'Members only' },
          ]}
          onChange={set('forum_read')}
        />
      </Section>
      <Section title="Membership">
        <Select
          label="Membership"
          value={f.membership}
          options={[
            { value: 'free', label: 'Free' },
            { value: 'paid', label: plus ? 'Paid membership' : 'Paid membership (needs Events Plus)' },
          ]}
          onChange={set('membership')}
        />
        {f.membership === 'paid' ? (
          <>
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <View style={{ flex: 1 }}>
                <Field label="Price ($)" value={f.price} onChangeText={set('price')} keyboardType="decimal-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Select
                  label="Every"
                  value={f.period}
                  options={[
                    { value: 'year', label: 'Year' },
                    { value: 'month', label: 'Month' },
                    { value: 'once', label: 'Once only' },
                  ]}
                  onChange={set('period')}
                />
              </View>
            </View>
            <Field label="Group ABN" value={f.abn} onChangeText={set('abn')} keyboardType="number-pad" maxLength={14} hint="Paid memberships need the group's ABN" />
          </>
        ) : null}
        <Field label="Member perks" optional value={f.perks} onChangeText={set('perks')} maxLength={200} placeholder="e.g. Cheaper show entry, club shirt" />
      </Section>
      <FormError message={err} />
      <Note>Plan: {plus ? `Events Plus${g.plus_until ? ` until ${g.plus_until}` : ''}` : 'Free'}. Your plan and billing are managed in the group dashboard on the website.</Note>
      <Text style={{ fontSize: F.small, color: C.sub }}>Invite code: {g.invite_code}</Text>
    </Screen>
  );
}
