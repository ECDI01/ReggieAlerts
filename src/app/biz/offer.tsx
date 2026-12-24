import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Btn, Card, ErrorBox, Field, FormError, Loading, Note, Screen, Section, Select, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import type { SponsorGroup } from '../../lib/biz';
import { pickPhotos } from '../../lib/files';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

export default function BizOffer() {
  const { p, group, kind: k0 } = useLocalSearchParams<{ p: string; group: string; kind: 'std' | 'big' }>();
  const { data, error, loading, reload } = useLoad(() => api.get<{ items: SponsorGroup[] }>('bizdash/groups', { provider: p }), [p]);
  const [kind, setKind] = useState<'std' | 'big'>(k0 === 'big' ? 'big' : 'std');
  const [days, setDays] = useState('30');
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [img, setImg] = useState<{ id: number; url: string } | null>(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  if (loading && !data) return <Screen back title="Make an offer"><Loading /></Screen>;
  const g = data?.items.find((x) => String(x.id) === group);
  if (error || !g) return <Screen back title="Make an offer"><ErrorBox message={error || 'This group is no longer open for sponsors.'} onRetry={reload} /></Screen>;

  const spot = g.spots[kind];
  const price = spot.prices.find((x) => String(x.days) === days) ?? spot.prices[0];
  const kinds = (['std', 'big'] as const).filter((x) => g.spots[x].can);

  const pick = async () => {
    const files = await pickPhotos(1);
    if (!files.length) return;
    setBusy('img');
    try {
      const r = await api.form<{ id: number; url: string }>('bizdash/sponsor/image', { provider: p }, [['image', files[0]]]);
      setImg({ id: r.id, url: r.url });
    } catch (e) {
      Alert.alert('Picture not added', errorText(e));
    } finally {
      setBusy('');
    }
  };

  const send = async () => {
    setErr('');
    if (headline.trim().length < 4) return setErr('Add a short headline for your ad.');
    if (body.trim().length < 10) return setErr('Add a line or two about your offer.');
    if (kind === 'big' && !img) return setErr('A featured ad needs a picture.');
    setBusy('send');
    try {
      const r = await api.post<{ message: string }>('bizdash/sponsor', { provider: p, group: g.id, kind, days: Number(days), headline, body, image_id: img?.id ?? 0 });
      Alert.alert('Offer sent', r.message);
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen back title="Make an offer" footer={<Btn icon="send" label={`Send offer · ${price?.price ?? ''}`} busy={busy === 'send'} onPress={send} />}>
      <Card>
        <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>{g.name}</Text>
        <Text style={{ fontSize: F.small, color: C.sub }}>
          {g.town} {g.state} · {g.active} active members
        </Text>
        <Text style={{ fontSize: F.small, color: C.text }}>{spot.words}</Text>
      </Card>
      {kinds.length > 1 ? (
        <Select label="Ad type" value={kind} options={kinds.map((x) => ({ value: x, label: x === 'big' ? 'Featured ad with a large picture (2× price)' : 'Standard ad' }))} onChange={(v) => setKind(v as 'std' | 'big')} />
      ) : (
        <Tag label={kind === 'big' ? 'FEATURED AD' : 'STANDARD AD'} kind="black" />
      )}
      <Select label="How long" value={days} options={spot.prices.map((x) => ({ value: String(x.days), label: `${x.days} days · ${x.price} (${x.per_day}/day)${x.save ? ` · save ${x.save}` : ''}` }))} onChange={setDays} />
      {price ? (
        <Text style={{ fontSize: F.small, color: C.sub }}>
          The group gets {price.group_gets}, Reggie keeps {price.fee}. You only pay if the group accepts.
        </Text>
      ) : null}
      <Field label="Headline" value={headline} onChangeText={setHeadline} maxLength={60} placeholder="e.g. 10% off detailing for club members" hint={`${headline.length}/60`} />
      <Field label="Your offer" value={body} onChangeText={setBody} maxLength={140} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} placeholder="e.g. Hand wash, cut and polish. Mention the club when you book." hint={`${body.length}/140`} />
      {kind === 'big' ? (
        <Section title="Picture">
          {img ? <Image source={{ uri: img.url }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} /> : null}
          <Btn kind="line" icon="image" label={img ? 'Change picture' : 'Choose a picture'} busy={busy === 'img'} onPress={pick} />
          <Text style={{ fontSize: F.small, color: C.sub }}>A wide photo of your work or shop looks best. No number plates you can read.</Text>
        </Section>
      ) : null}
      <FormError message={err} />
      <Note>Links and web addresses are taken out of ads. People tap your ad to see your Reggie listing.</Note>
      <View style={{ height: S.md }} />
    </Screen>
  );
}
