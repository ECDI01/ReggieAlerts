import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Dimensions, Image, Linking, ScrollView, Text, View } from 'react-native';
import { Badge, Button, Card, Choice, Field, H2, Loading, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { downloadAndShare } from '../../lib/download';
import { niceDate } from '../../lib/helpers';
import { useLoad } from '../../lib/useLoad';
import { colors, space } from '../../lib/theme';

const REASONS = ['Looks like a scam', 'Wrong or misleading details', 'Car may be stolen', 'Offensive', 'Other'].map((r) => ({ value: r, label: r }));

export default function SaleListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { signedIn } = useAuth();
  const { data: c, loading, error, reload } = useLoad(() => api.get(`sales/${id}`), [id]);
  const [phone, setPhone] = useState<string | null>(null);
  const [mode, setMode] = useState<'' | 'message' | 'report'>('');
  const [text, setText] = useState('');
  const [reason, setReason] = useState(REASONS[0].value);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const width = Dimensions.get('window').width;

  if (loading) return <Loading />;
  if (error || !c) return <Screen><Notice text={error ?? 'Not found'} onRetry={reload} /></Screen>;
  const specs: [string, any][] = [
    ['Year', c.year],
    ['Kilometres', c.odometer ? `${Number(c.odometer).toLocaleString('en-AU')} km` : ''],
    ['Body', c.body],
    ['Transmission', c.transmission],
    ['Fuel', c.fuel],
    ['Drive', c.drive],
    ['Seats', c.seats],
    ['Colour', c.colour],
    ['Rego until', c.rego_expiry],
    ['Plate', c.plate],
    ['Location', [c.suburb, c.state].filter(Boolean).join(' ')],
  ];
  const needSignIn = () => router.push('/sign-in');

  const getPhone = async () => {
    if (!signedIn) return needSignIn();
    setBusy('phone');
    try {
      const r = await api.get(`sales/${id}/phone`);
      setPhone(String(r?.phone ?? ''));
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const send = async () => {
    setBusy(mode);
    setMsg(null);
    try {
      if (mode === 'message') {
        const r = await api.post(`sales/${id}/message`, { body: text });
        setMode('');
        setText('');
        if (r?.thread) router.push({ pathname: '/sales/thread/[id]', params: { id: String(r.thread) } });
        else setMsg({ kind: 'ok', text: r?.message ?? 'Message sent.' });
      } else {
        const r = await api.post(`sales/${id}/report`, { reason, note: text });
        setMsg({ kind: 'ok', text: r?.message ?? 'Thanks, our team will take a look.' });
        setMode('');
        setText('');
      }
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const logbookPdf = async () => {
    setBusy('pdf');
    try {
      await downloadAndShare(`sales/${id}/logbook-pdf`, `Service-history-${id}.pdf`);
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen padded={false}>
      <Stack.Screen options={{ title: String(c.title ?? 'Car for sale') }} />
      {(c.photos ?? []).length ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {c.photos.map((p: any, i: number) => (
            <Image key={i} source={{ uri: p.url }} style={{ width, height: 260 }} resizeMode="cover" />
          ))}
        </ScrollView>
      ) : null}
      <View style={{ padding: space.lg }}>
        {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{String(c.title)}</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.magenta, marginVertical: 4 }}>{c.price_text}</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: space.md, flexWrap: 'wrap' }}>
          {c.status === 'sold' ? <Badge text="Sold" /> : null}
          {c.verified ? <Badge text="Verified owner" kind="ok" /> : null}
          {c.safety_cert ? <Badge text="Safety cert" kind="ok" /> : null}
          {c.demo ? <Badge text="Example" kind="warn" /> : null}
        </View>
        <Card>
          {specs.filter(([, v]) => v).map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderColor: colors.line }}>
              <P muted>{k}</P>
              <P style={{ fontWeight: '600' }}>{String(v)}</P>
            </View>
          ))}
        </Card>
        {c.description ? (
          <Card>
            <H2>About this car</H2>
            <P>{c.description}</P>
            {(c.features ?? []).length ? <P muted style={{ marginTop: space.sm }}>{c.features.join(' · ')}</P> : null}
          </Card>
        ) : null}
        {c.logbook ? (
          <Card>
            <H2>Reggie service history</H2>
            <P muted>
              {c.logbook.entries} record{c.logbook.entries === 1 ? '' : 's'}
              {c.logbook.last ? `, last ${niceDate(c.logbook.last)}` : ''}
              {c.logbook.last_odo ? ` at ${Number(c.logbook.last_odo).toLocaleString('en-AU')} km` : ''}
            </P>
            <Button title="Download service history (PDF)" kind="dark" icon="document-text-outline" onPress={logbookPdf} busy={busy === 'pdf'} />
          </Card>
        ) : null}

        {c.mine ? (
          <Notice kind="info" text="This is your listing. Edit it from My Garage > your car > Sell this car." />
        ) : mode ? (
          <Card>
            <H2>{mode === 'message' ? `Message ${c.seller ?? 'the seller'}` : 'Report this listing'}</H2>
            {mode === 'report' ? <Choice options={REASONS} value={reason} onChange={setReason} /> : null}
            <Field value={text} onChangeText={setText} multiline placeholder={mode === 'message' ? 'Hi, is this still available?' : 'Anything else we should know? (optional)'} />
            <Button title="Send" onPress={send} busy={busy === mode} disabled={mode === 'message' && !text.trim()} />
            <Button title="Cancel" kind="plain" onPress={() => setMode('')} />
          </Card>
        ) : c.status !== 'sold' ? (
          <>
            <Button title={`Message ${c.seller ?? 'the seller'}`} icon="chatbubble-ellipses" onPress={() => (signedIn ? setMode('message') : needSignIn())} />
            {c.has_phone ? (
              phone ? (
                <Button title={`Call ${phone}`} kind="outline" icon="call" onPress={() => Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`)} />
              ) : (
                <Button title="Show phone number" kind="outline" icon="call-outline" onPress={getPhone} busy={busy === 'phone'} />
              )
            ) : null}
            <Button title="Report listing" kind="plain" onPress={() => setMode('report')} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}
