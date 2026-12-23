import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, ScrollView, Share, Text, useWindowDimensions, View } from 'react-native';
import { Btn, Card, ErrorBox, Field, FormError, Loading, Note, Plate, Screen, Section, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { openPrivateFile } from '../../lib/files';
import { day, km } from '../../lib/format';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import type { Sale } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

const REASONS = ['Looks like a scam', 'Wrong details', 'Already sold', 'Offensive', 'Other'];

export default function SaleListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const { width } = useWindowDimensions();
  const { data: s, error, loading, reload } = useLoad(() => api.get<Sale>(`sales/${id}`), [id]);
  const [page, setPage] = useState(0);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const send = async () => {
    if (!user) return router.push({ pathname: '/sign-in', params: { next: `/sales/${id}` } });
    if (msg.trim().length < 2) return setErr('Write a message to the seller.');
    setBusy('send');
    setErr('');
    try {
      const r = await api.post<{ thread?: number; message: string }>(`sales/${id}/message`, { body: msg.trim() });
      setMsg('');
      if (r.thread) router.push({ pathname: '/messages/sale/[id]', params: { id: String(r.thread) } });
      else Alert.alert('Sent', r.message);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };

  const report = () =>
    Alert.alert('Report this listing', 'What\'s wrong?', [
      ...REASONS.map((reason) => ({
        text: reason,
        onPress: async () => {
          try {
            const r = await api.post<{ message: string }>(`sales/${id}/report`, { reason });
            Alert.alert('Thanks', r.message);
          } catch (e) {
            Alert.alert('Could not report', errorText(e));
          }
        },
      })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);

  const pdf = async () => {
    setBusy('pdf');
    try {
      await openPrivateFile(`sales/${id}/logbook-pdf`, `Logbook-${id}.pdf`);
    } catch (e) {
      Alert.alert('Logbook', errorText(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen title={s?.title ?? 'Car for sale'} back pad={false}>
      {loading && !s ? <Loading /> : null}
      {error ? (
        <View style={{ padding: S.lg }}>
          <ErrorBox message={error} onRetry={reload} />
        </View>
      ) : null}
      {s ? (
        <>
          {s.photos.length ? (
            <View>
              <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
                {s.photos.map((p, i) => (
                  <Image key={p.id} source={{ uri: p.url }} style={{ width, height: (width * 3) / 4, backgroundColor: C.hover }} accessibilityLabel={`Photo ${i + 1} of ${s.photos.length}`} />
                ))}
              </ScrollView>
              <View style={{ position: 'absolute', right: 10, bottom: 10, backgroundColor: C.black, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: C.white, fontSize: 12, fontWeight: '800' }}>
                  {page + 1} / {s.photos.length}
                </Text>
              </View>
            </View>
          ) : null}
          <View style={{ padding: S.lg, gap: S.lg }}>
            <View style={{ gap: 6 }}>
              {s.status === 'sold' ? <Tag label="SOLD" kind="red" /> : null}
              <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>{s.title}</Text>
              <Text style={{ fontSize: 30, fontWeight: '900', color: C.red }}>{s.price_text}</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>
                {[s.suburb, s.state, s.postcode].filter(Boolean).join(' ')}
                {s.published ? ` · listed ${day(s.published.slice(0, 10))}` : ''}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {s.verified ? <Tag label="OWNER CONFIRMED" kind="black" /> : null}
                {s.safety_cert ? <Tag label="SAFETY CERTIFICATE" /> : null}
                {s.demo ? <Tag label="EXAMPLE LISTING" /> : null}
              </View>
            </View>

            {s.mine ? (
              <Note title="This is your listing">Manage it from the car's page in your garage.</Note>
            ) : s.status === 'active' ? (
              <Card>
                <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>Message {s.seller || 'the seller'}</Text>
                <Field label="Your message" value={msg} onChangeText={setMsg} multiline maxLength={2000} placeholder="Hi, is it still available? When could I see it?" />
                <FormError message={err} />
                <Btn label={user ? 'Send message' : 'Sign in to message'} icon="send" busy={busy === 'send'} onPress={send} />
                <Text style={{ fontSize: F.small, color: C.sub }}>Chat stays in the app. Phone numbers aren't shared. Never pay before you've seen the car.</Text>
              </Card>
            ) : null}

            <Section title="Details">
              <View style={{ backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line }}>
                {[
                  ['Kilometres', s.odometer ? km(s.odometer) : ''],
                  ['Body', s.body],
                  ['Transmission', s.transmission],
                  ['Fuel', s.fuel],
                  ['Drive', s.drive ?? ''],
                  ['Seats', s.seats ? String(s.seats) : ''],
                  ['Colour', s.colour],
                  ['Variant', s.variant],
                  ['Rego until', s.rego_expiry ?? ''],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <View key={k} style={{ flexDirection: 'row', padding: S.md, borderBottomWidth: 1, borderBottomColor: C.line }}>
                      <Text style={{ width: 120, fontSize: F.small, color: C.sub, fontWeight: '700' }}>{k}</Text>
                      <Text style={{ flex: 1, fontSize: F.body, color: C.text }}>{v}</Text>
                    </View>
                  ))}
              </View>
              {s.plate ? <Plate rego={s.plate} state={s.state} /> : null}
            </Section>

            {s.description ? (
              <Section title="From the seller">
                <Text style={{ fontSize: F.body, lineHeight: 23, color: C.text }}>{s.description}</Text>
              </Section>
            ) : null}
            {s.features?.length ? (
              <Section title="Features">
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {s.features.map((f) => (
                    <Tag key={f} label={f.toUpperCase()} />
                  ))}
                </View>
              </Section>
            ) : null}

            {s.logbook ? (
              <Section title="Service history">
                <Card>
                  <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>
                    {s.logbook.entries} logbook entr{s.logbook.entries === 1 ? 'y' : 'ies'}
                  </Text>
                  <Text style={{ fontSize: F.small, color: C.sub }}>
                    {[s.logbook.last ? `Last: ${day(s.logbook.last)}` : '', s.logbook.last_odo ? `at ${km(s.logbook.last_odo)}` : '', s.logbook.workshops ? `${s.logbook.workshops} by workshops` : ''].filter(Boolean).join(' · ')}
                  </Text>
                  <Btn kind="line" icon="file-text" label="See the logbook (PDF)" busy={busy === 'pdf'} onPress={pdf} />
                  <Text style={{ fontSize: 12, color: C.sub }}>The PDF has a code you can check on the Reggie Alerts website.</Text>
                </Card>
              </Section>
            ) : null}

            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Btn small kind="line" icon="share-2" label="Share" onPress={() => Share.share({ message: `${s.title}, ${s.price_text}: ${s.url}` })} />
              {!s.mine ? <Btn small kind="ghost" icon="flag" label="Report" onPress={report} /> : null}
            </View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}
