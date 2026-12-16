import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Map } from '../../../components/Map';
import { mapOn } from '../../../lib/police';
import { Badge, Button, Card, Field, H2, Notice, P, Screen, HeadingBar, Toggle } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { cache } from '../../../lib/cache';
import { niceDate } from '../../../lib/helpers';
import { space } from '../../../lib/theme';

/** One message about a car, with Fake report / Report abuse / Delete. */
export default function CarMessage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshMe, config } = useAuth();
  const [m, setM] = useState<any>(cache.get(`carmsg-${id}`) ?? null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [mode, setMode] = useState<'' | 'fake' | 'flag'>('');
  const [reason, setReason] = useState('');
  const [blockToo, setBlockToo] = useState(false);
  const [busy, setBusy] = useState(false);

  // Opened from a notification: find it in the list.
  useEffect(() => {
    if (m) return;
    api.get('inbox').then((r) => setM((r?.messages ?? []).find((x: any) => String(x.id) === String(id)) ?? null)).catch(() => {});
  }, [id, m]);

  // Opening it marks it read.
  useEffect(() => {
    if (m?.status === 'unread') {
      api.post(`inbox/${id}`, { action: 'read' }).then(() => refreshMe()).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.id]);

  const act = async (action: string, extra: any = {}) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post(`inbox/${id}`, { action, ...extra });
      refreshMe();
      if (action === 'delete') return router.back();
      setMsg({ kind: 'ok', text: r?.message ?? 'Done.' });
      setM({ ...m, status: action === 'fake' ? 'fake' : action === 'unfake' ? 'read' : action === 'flag' ? 'flagged' : m.status });
      setMode('');
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  if (!m) return <Screen><P muted>Loading…</P></Screen>;
  const fake = m.status === 'fake';
  const t = m.trust ?? {};

  return (
    <Screen>
      <Stack.Screen options={{ title: String(m.type ?? 'Message') }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <HeadingBar text={String(m.type)} tone="red" style={{ marginHorizontal: -space.lg, marginTop: -space.lg }} />
        <H2 style={{ marginTop: space.sm }}>{String(m.vehicle)}</H2>
        <P muted>{niceDate(m.received)}</P>
        <P style={{ marginTop: space.md }}>{String(m.body)}</P>
        {m.from || m.contact ? (
          <P style={{ marginTop: space.md, fontWeight: '700' }}>From {m.from || 'a witness'}{m.contact ? ` · ${m.contact}` : ''}</P>
        ) : (
          <P muted style={{ marginTop: space.md }}>The sender chose not to leave contact details.</P>
        )}
        <P muted style={{ marginTop: 6 }}>{t.member ? 'Registered member' : 'Anonymous sender'}</P>
        {t.to_you_30d > 1 ? <P muted>{t.to_you_30d} messages from this sender to you in 30 days</P> : null}
        {t.others_fake ? <Notice kind="warn" text="Other owners have marked this sender's messages as fake." /> : null}
        {mapOn(config) && m.lat !== null && m.lat !== undefined ? (
          <>
            <P style={{ marginTop: space.md, fontWeight: '700' }}>Where they were</P>
            <Map markers={[{ id: 'm', lat: Number(m.lat), lng: Number(m.lng), title: 'Where the message was sent from', kind: 'last' }]} height={200} style={{ marginTop: space.xs }} />
          </>
        ) : null}
      </Card>

      {fake ? <Notice kind="warn" text="Marked as a fake report. This sender can no longer message you." /> : null}

      {mode === 'fake' ? (
        <Card>
          <H2>Mark as a fake report?</H2>
          <P muted style={{ marginBottom: space.md }}>For pranks or untrue messages. Our team reviews every fake report. Nobody is blocked automatically.</P>
          <Field label="Anything we should know? (optional)" value={reason} onChangeText={setReason} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md }}>
            <P style={{ flex: 1, paddingRight: space.sm }}>Also stop this sender messaging me (they won't be told)</P>
            <Toggle value={blockToo} onValueChange={setBlockToo} />
          </View>
          <Button title="Mark as fake" kind="danger" busy={busy} onPress={() => act('fake', { block: blockToo, reason })} />
          <Button title="Cancel" kind="plain" onPress={() => setMode('')} />
        </Card>
      ) : mode === 'flag' ? (
        <Card>
          <H2>Report abuse</H2>
          <Field label="What's wrong with it?" value={reason} onChangeText={setReason} multiline />
          <Button title="Send to our team" busy={busy} onPress={() => act('flag', { reason })} />
          <Button title="Cancel" kind="plain" onPress={() => setMode('')} />
        </Card>
      ) : (
        <>
          {fake ? (
            <Button title="Undo fake report" kind="outline" busy={busy} onPress={() => act('unfake')} />
          ) : !m.stolen ? (
            <Button title="Fake report" kind="dark" icon="flag-outline" onPress={() => setMode('fake')} />
          ) : null}
          {m.status !== 'flagged' && !fake ? <Button title="Report abuse" kind="outline" onPress={() => setMode('flag')} /> : null}
          <Button
            title="Delete"
            kind="plain"
            onPress={() =>
              Alert.alert('Delete this message?', undefined, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => act('delete') },
              ])
            }
          />
        </>
      )}
      <P muted style={{ marginTop: space.lg, fontSize: 13 }}>
        If someone is using Reggie to harass or frighten you, contact police: 000 in an emergency, otherwise Policelink 131 444.
      </P>
    </Screen>
  );
}
