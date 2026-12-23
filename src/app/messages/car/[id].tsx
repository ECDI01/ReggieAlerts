import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Field, FormError, Loading, Note, Screen, Section, Tag, Toggle } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { when } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type CarMsg = {
  id: number;
  vehicle: string;
  type: string;
  body: string;
  from: string;
  status: 'unread' | 'read' | 'flagged' | 'fake';
  received: string;
  stolen: boolean;
  trust: { member: boolean; others_fake: number; to_you_30d: number };
};

export default function CarMessage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshMe } = useSession();
  const { data, error, loading, reload } = useLoad(() => api.get<{ messages: CarMsg[] }>('inbox'), [id]);
  const m = data?.messages.find((x) => String(x.id) === id);
  const marked = useRef(false);
  const [mode, setMode] = useState<'' | 'flag' | 'fake'>('');
  const [reason, setReason] = useState('');
  const [block, setBlock] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (m && m.status === 'unread' && !marked.current) {
      marked.current = true;
      api.post(`inbox/${m.id}`, { action: 'read' }).then(() => refreshMe()).catch(() => {});
    }
  }, [m, refreshMe]);

  const act = async (action: string, extra: Record<string, unknown> = {}) => {
    if (!m) return;
    setBusy(action);
    setErr('');
    try {
      const r = await api.post<{ message?: string }>(`inbox/${m.id}`, { action, ...extra });
      if (action === 'delete') {
        refreshMe();
        router.back();
        return;
      }
      if (r?.message) Alert.alert('Done', r.message);
      setMode('');
      setReason('');
      reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen title="Message about your car" back>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !m ? <Empty title="Message not found" body="It may have been deleted." /> : null}
      {m ? (
        <>
          <Card>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <Tag label={m.type.toUpperCase()} kind="red" />
              {m.status === 'flagged' ? <Tag label="REPORTED" kind="black" /> : null}
              {m.status === 'fake' ? <Tag label="MARKED FAKE" kind="black" /> : null}
            </View>
            <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>
              {m.vehicle} · {when(m.received)}
            </Text>
            <Text style={{ fontSize: F.large, lineHeight: 25, color: C.text }}>{m.body}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>From {m.from || 'someone who isn\'t signed in'}</Text>
          </Card>

          {m.trust.others_fake > 0 ? (
            <Note kind="warn" title="Be careful">{`Other owners have marked messages from this sender as fake (${m.trust.others_fake}).`}</Note>
          ) : m.trust.to_you_30d > 2 ? (
            <Note>{`This sender has messaged you ${m.trust.to_you_30d} times in the last 30 days.`}</Note>
          ) : null}
          <Note>Reggie Alerts never shares your details, and the sender can't see if you've read this. If something's wrong with your car right now, check it safely or call the police.</Note>

          {mode === 'flag' ? (
            <Card>
              <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>Report this message</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>For harassment, threats or anything that worries you. Our team can identify who sent it and help police if needed.</Text>
              <Field label="What's wrong?" value={reason} onChangeText={setReason} multiline maxLength={200} />
              <FormError message={err} />
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                <Btn label="Send report" busy={busy === 'flag'} onPress={() => act('flag', { reason })} style={{ flex: 1 }} />
                <Btn kind="line" label="Cancel" onPress={() => setMode('')} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : mode === 'fake' ? (
            <Card>
              <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>Mark as fake</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>For pranks and made-up messages. It helps warn other owners.</Text>
              <Field label="Why" value={reason} onChangeText={setReason} maxLength={200} optional />
              <Toggle label="Stop this sender messaging me" hint="Only about your cars. They won't be told." value={block} onChange={setBlock} />
              <FormError message={err} />
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                <Btn label="Mark fake" busy={busy === 'fake'} onPress={() => act('fake', { reason, block: block ? 1 : 0 })} style={{ flex: 1 }} />
                <Btn kind="line" label="Cancel" onPress={() => setMode('')} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <Section title="Options">
              <View style={{ gap: S.sm }}>
                {m.status !== 'flagged' ? <Btn kind="line" icon="flag" label="Report this message" onPress={() => setMode('flag')} /> : null}
                {m.status === 'fake' ? (
                  <Btn kind="line" label="It wasn't fake" busy={busy === 'unfake'} onPress={() => act('unfake')} />
                ) : (
                  <Btn kind="line" icon="slash" label="Mark as fake" onPress={() => setMode('fake')} />
                )}
                <Btn kind="ghost" icon="trash-2" label="Delete" busy={busy === 'delete'} onPress={() => Alert.alert('Delete this message?', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => act('delete') }])} />
                <FormError message={err} />
              </View>
            </Section>
          )}
        </>
      ) : null}
    </Screen>
  );
}
