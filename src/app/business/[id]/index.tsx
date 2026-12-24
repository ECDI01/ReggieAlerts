import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Stars } from '../../../components/Stars';
import { Btn, Card, Empty, ErrorBox, Icon, Loading, Note, Screen, Section, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { when } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import type { Biz } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

type Times = { times: { id: number; day: string; time: string; label: string }[] };

export default function Business() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const { data, error, loading, reload, setData } = useLoad(async () => {
    const [b, t] = await Promise.all([api.get<Biz>(`directory/${id}`), api.get<Times>(`biz/${id}/times`).catch(() => ({ times: [] }))]);
    return { b, times: t.times };
  }, [id]);
  const [saving, setSaving] = useState(false);
  const b = data?.b;

  const save = async () => {
    if (!user) return router.push({ pathname: '/sign-in', params: { next: `/business/${id}` } });
    if (!b || !data) return;
    setSaving(true);
    try {
      const r = await api.post<{ saved: boolean }>(`directory/${id}/save`);
      setData({ ...data, b: { ...b, saved: typeof r?.saved === 'boolean' ? r.saved : !b.saved } });
    } catch (e) {
      Alert.alert('Could not save', errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const ask = (kind: 'quote' | 'message') => {
    if (!user) return router.push({ pathname: '/sign-in', params: { next: `/business/${id}` } });
    router.push({ pathname: '/business/[id]/request', params: { id, kind } });
  };

  const report = (rid: number) =>
    Alert.alert('Report this review?', 'Our team will check it against the community guidelines.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report',
        onPress: async () => {
          try {
            await api.post(`directory/reviews/${rid}/report`, { reason: 'Reported from the app' });
            Alert.alert('Thanks', 'We\'ll take a look.');
          } catch (e) {
            Alert.alert('Could not report', errorText(e));
          }
        },
      },
    ]);

  return (
    <Screen
      title={b?.name ?? 'Business'}
      back
      right={
        b ? (
          <Pressable accessibilityRole="button" accessibilityLabel={b.saved ? 'Remove from saved' : 'Save this business'} hitSlop={10} disabled={saving} onPress={save}>
            <Icon name="heart" size={22} color={b.saved ? C.red : C.white} />
          </Pressable>
        ) : null
      }
    >
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {b ? (
        <>
          <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
            <View style={st.logo}>{b.logo ? <Image source={{ uri: b.logo }} style={StyleSheet.absoluteFill} /> : <Text style={{ color: C.white, fontSize: 30, fontWeight: '900' }}>{b.name.slice(0, 1).toUpperCase()}</Text>}</View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>{b.name}</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>{b.cat_label}</Text>
              <Stars rating={b.rating} count={b.rating_count} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {b.featured ? <Tag label="FEATURED" kind="red" /> : null}
            {b.claimed ? <Tag label="ON REGGIE ALERTS" kind="black" /> : null}
            {b.demo ? <Tag label="EXAMPLE LISTING" /> : null}
          </View>

          {b.owner ? (
            <View style={{ gap: S.sm }}>
              <Note>This is your business.</Note>
              <Btn kind="black" icon="briefcase" label="Open business dashboard" onPress={() => router.push('/biz')} />
            </View>
          ) : null}
          {b.claimable && !b.owner ? <Btn kind="line" icon="flag" label="Is this your business? Claim it" onPress={() => router.push({ pathname: '/business/[id]/claim', params: { id } })} /> : null}

          {b.contactable && !b.owner ? (
            <View style={{ gap: S.sm }}>
              {b.quotes ? <Btn label="Ask for a quote" icon="file-text" onPress={() => ask('quote')} /> : null}
              <Btn kind={b.quotes ? 'line' : 'red'} label="Send a message" icon="message-square" onPress={() => ask('message')} />
            </View>
          ) : !b.contactable ? (
            <Note title="Not on Reggie Alerts yet">This business hasn't claimed its listing, so it can't get messages here. Call them directly.</Note>
          ) : null}

          {data?.times.length && b.contactable && !b.owner ? (
            <Section title="Next free times">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {data.times.map((t) => (
                  <View key={t.id} style={st.time}>
                    <Text style={{ fontWeight: '800', fontSize: F.small, color: C.text }}>{t.day}</Text>
                    <Text style={{ fontSize: F.small, color: C.sub }}>{t.time}</Text>
                  </View>
                ))}
              </View>
              <Text style={{ fontSize: F.small, color: C.sub }}>Ask for a quote and they can offer you one of these.</Text>
            </Section>
          ) : null}

          <View>
            {b.phone ? <Row icon="phone" text={b.phone} onPress={() => Linking.openURL(`tel:${b.phone.replace(/[^0-9+]/g, '')}`)} /> : null}
            {b.address || b.suburb ? (
              <Row icon="map-pin" text={[b.address, b.suburb, b.state, b.postcode].filter(Boolean).join(', ')} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([b.name, b.address, b.suburb, b.state].filter(Boolean).join(' '))}`)} />
            ) : null}
            {b.website ? <Row icon="globe" text={b.website.replace(/^https?:\/\//, '')} onPress={() => Linking.openURL(/^https?:/.test(b.website) ? b.website : `https://${b.website}`)} /> : null}
            <Row icon="share-2" text="Share this business" onPress={() => Share.share({ message: `${b.name} on Reggie Alerts: ${b.url}` })} />
          </View>

          {b.about ? (
            <Section title="About">
              <Text style={{ fontSize: F.body, lineHeight: 22, color: C.text }}>{b.about.replace(/<[^>]+>/g, '').trim()}</Text>
            </Section>
          ) : null}
          {b.services?.length ? (
            <Section title="Services">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {b.services.map((s) => (
                  <Tag key={s} label={s.toUpperCase()} />
                ))}
              </View>
            </Section>
          ) : null}
          {b.hours?.length ? (
            <Section title="Hours">
              <Card style={{ gap: 4 }}>
                {b.hours.map((h, i) => (
                  <Text key={i} style={{ fontSize: F.body, color: C.text }}>
                    {h}
                  </Text>
                ))}
              </Card>
            </Section>
          ) : null}
          {b.areas?.length ? (
            <Section title="Areas served">
              <Text style={{ fontSize: F.body, color: C.text }}>{b.areas.join(', ')}</Text>
            </Section>
          ) : null}

          <Section
            title={`Reviews (${b.rating_count})`}
            right={b.can_review && !b.owner ? <Btn small kind="ghost" label={b.my_review ? 'Edit my review' : 'Write a review'} onPress={() => (user ? router.push({ pathname: '/business/[id]/review', params: { id } }) : router.push('/sign-in'))} /> : null}
          >
            {b.my_review?.hidden ? <Note kind="warn">Your review is hidden while our team checks it.</Note> : null}
            {b.reviews?.length ? (
              b.reviews.map((r) => (
                <Card key={r.id}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{r.name}</Text>
                    <Text style={{ fontSize: 12, color: C.faint }}>{when(r.date).split(',')[0]}</Text>
                  </View>
                  <Stars rating={r.rating} count={1} />
                  {r.body ? <Text style={{ fontSize: F.body, lineHeight: 22, color: C.text }}>{r.body}</Text> : null}
                  {!r.mine ? <Btn small kind="ghost" label="Report" onPress={() => report(r.id)} style={{ alignSelf: 'flex-start' }} /> : null}
                </Card>
              ))
            ) : (
              <Empty icon="star" title="No reviews yet" body="Used this business? Help others by leaving a review." />
            )}
          </Section>
        </>
      ) : null}
    </Screen>
  );
}

function Row({ icon, text, onPress }: { icon: any; text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.hover }]}>
      <Icon name={icon} size={18} />
      <Text style={{ flex: 1, fontSize: F.body, color: C.text }}>{text}</Text>
      <Icon name="chevron-right" size={18} color={C.faint} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  logo: { width: 76, height: 76, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  time: { borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, paddingHorizontal: 12, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, paddingHorizontal: S.lg, minHeight: 54, borderBottomWidth: 1, borderBottomColor: C.line },
});
