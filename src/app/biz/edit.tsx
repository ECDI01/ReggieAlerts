import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Btn, Empty, Field, FormError, Loading, Note, Screen, Section, Select, Toggle } from '../../components/ui';
import { api, errorText, type Upload } from '../../lib/api';
import { pickPhotos } from '../../lib/files';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';

type Fields = Record<string, string>;

export default function EditBusiness() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, config, refreshMe } = useSession();
  const myBiz = (me as any)?.my_biz;
  const item = (myBiz?.items ?? []).find((b: any) => String(b.id) === String(id));
  const cats: Record<string, string> = myBiz?.cats ?? {};
  const [f, setF] = useState<Fields | null>(null);
  const [quotes, setQuotes] = useState(false);
  const [logo, setLogo] = useState<Upload | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!me) refreshMe().catch(() => {});
  }, [me, refreshMe]);
  useEffect(() => {
    if (item && !f) {
      const src: Fields = item.fields ?? {};
      setF({
        name: src.name ?? item.name ?? '',
        category: src.category ?? '',
        description: src.description ?? '',
        services: src.services ?? '',
        hours: src.hours ?? '',
        suburb: src.suburb ?? '',
        postcode: src.postcode ?? '',
        state: src.state || 'QLD',
        address: src.address ?? '',
        areas: src.areas ?? '',
        phone: src.phone ?? '',
        email: src.email ?? '',
        website: src.website ?? '',
        abn: src.abn ?? '',
        logo: src.logo ?? '',
      });
      setQuotes(src.quotes === '1');
    }
  }, [item, f]);

  if (!me) return <Screen back title="Edit business"><Loading /></Screen>;
  if (!item) return <Screen back title="Edit business"><Empty icon="briefcase" title="Business not found" body="Only the owner can edit a business." /></Screen>;
  if (!f) return <Screen back title="Edit business"><Loading /></Screen>;

  const set = (k: string) => (v: string) => setF({ ...f, [k]: v });
  const pick = async () => {
    const files = await pickPhotos(1);
    if (files.length) {
      setLogo(files[0]);
      setRemoveLogo(false);
    }
  };
  const save = async () => {
    setErr('');
    setBusy(true);
    try {
      const { logo: _old, ...fields } = f;
      await api.form(`my-business/${id}`, { ...fields, quotes: quotes ? 1 : 0, remove_logo: removeLogo ? 1 : 0 }, logo ? [['logo', logo]] : []);
      await refreshMe();
      Alert.alert('Saved', 'Your business details have been updated.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const shown = logo ? logo.uri : removeLogo ? '' : f.logo;

  return (
    <Screen back title="Edit business" footer={<Btn icon="check" label="Save changes" busy={busy} onPress={save} />}>
      <Section title="Logo">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <View style={{ width: 88, height: 88, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {shown ? <Image source={{ uri: shown }} style={{ width: 88, height: 88 }} /> : <Text style={{ color: C.white, fontSize: 34, fontWeight: '900' }}>{f.name.slice(0, 1).toUpperCase()}</Text>}
          </View>
          <View style={{ flex: 1, gap: S.sm }}>
            <Btn small kind="line" icon="image" label={shown ? 'Change logo' : 'Add a logo'} onPress={pick} />
            {shown ? (
              <Btn
                small
                kind="ghost"
                label="Remove logo"
                onPress={() => {
                  setLogo(null);
                  setRemoveLogo(true);
                }}
              />
            ) : null}
          </View>
        </View>
      </Section>
      <Section title="About the business">
        <Field label="Business name" value={f.name} onChangeText={set('name')} maxLength={160} />
        <Select label="Service type" value={f.category} options={Object.entries(cats).map(([value, label]) => ({ value, label: String(label) }))} onChange={set('category')} />
        <Field label="Describe the business" value={f.description} onChangeText={set('description')} multiline maxLength={2000} style={{ minHeight: 120, textAlignVertical: 'top' }} />
        <Field label="Services" optional value={f.services} onChangeText={set('services')} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} hint="One per line" />
        <Field label="Opening hours" optional value={f.hours} onChangeText={set('hours')} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} hint="One per line, e.g. Mon–Fri 7:30am–5pm" />
        <Field label="ABN" optional value={f.abn} onChangeText={set('abn')} keyboardType="number-pad" maxLength={20} />
      </Section>
      <Section title="Where">
        <Field label="Suburb or town" value={f.suburb} onChangeText={set('suburb')} maxLength={80} />
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <View style={{ flex: 1 }}>
            <Field label="Postcode" optional value={f.postcode} onChangeText={set('postcode')} keyboardType="number-pad" maxLength={4} />
          </View>
          <View style={{ flex: 1 }}>
            <Select label="State" value={f.state} options={config?.states ?? ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT']} onChange={set('state')} />
          </View>
        </View>
        <Field label="Street address" optional value={f.address} onChangeText={set('address')} maxLength={160} />
        <Field label="Areas you service" optional value={f.areas} onChangeText={set('areas')} maxLength={400} />
      </Section>
      <Section title="Business contact details">
        <Field label="Business phone" optional value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={40} />
        <Field label="Business email" optional value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <Field label="Website" optional value={f.website} onChangeText={set('website')} keyboardType="url" autoCapitalize="none" autoCorrect={false} />
        <Toggle label="Take quote requests and bookings through Reggie" value={quotes} onChange={setQuotes} />
      </Section>
      <FormError message={err} />
      <Note>Use your business name only, never a person's name. Changes show in the directory straight away.</Note>
    </Screen>
  );
}
