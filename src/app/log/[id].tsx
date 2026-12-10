import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Badge, Button, Card, H2, Loading, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cache } from '../../lib/cache';
import { downloadAndShare } from '../../lib/download';
import { money, niceDate } from '../../lib/helpers';
import { space } from '../../lib/theme';

/** One logbook entry. Business entries wait for the owner to accept or decline. */
export default function LogDetail() {
  const { id, vid, biz } = useLocalSearchParams<{ id: string; vid: string; biz?: string }>();
  const { refreshMe } = useAuth();
  const [l, setL] = useState<any>(cache.get(`log-${id}`) ?? null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (l || !vid) return;
    api.get(`vehicles/${vid}/logs`).then((r) => setL((r?.logs ?? []).find((x: any) => String(x.id) === String(id)) ?? null)).catch((e) => setMsg({ kind: 'error', text: errorText(e) }));
  }, [id, vid, l]);

  if (!l) return msg ? <Screen><Notice kind={msg.kind} text={msg.text} /></Screen> : <Loading />;
  const isOwner = !biz;

  const review = async (action: 'accept' | 'decline') => {
    setBusy(action);
    setMsg(null);
    try {
      const r = await api.post(`logs/${id}/review`, { action });
      setMsg({ kind: 'ok', text: r?.message ?? 'Done.' });
      setL({ ...l, status: action === 'accept' ? 'approved' : 'declined' });
      refreshMe();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const remove = () =>
    Alert.alert('Delete this entry?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`logs/${id}`);
            router.back();
          } catch (e) {
            setMsg({ kind: 'error', text: errorText(e) });
          }
        },
      },
    ]);

  const openFile = async (f: any, i: number) => {
    setBusy(`f${i}`);
    try {
      const name = String(f.name || `file-${i + 1}`);
      if (/\.pdf$/i.test(name)) {
        router.push({ pathname: '/pdf', params: { path: `logs/${id}/file?f=${i}`, name, title: name } });
        return;
      }
      await downloadAndShare(`logs/${id}/file?f=${i}`, name, /\.pdf$/i.test(name) ? 'application/pdf' : 'image/jpeg');
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Logbook entry' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <H2 style={{ flex: 1 }}>{String(l.type || 'Service')}</H2>
          {l.status === 'pending' ? <Badge text={isOwner ? 'Needs your OK' : 'Waiting for owner'} kind="magenta" /> : l.status === 'declined' ? <Badge text="Declined" kind="danger" /> : null}
        </View>
        <P muted>{[niceDate(l.date), l.by_mechanic ? `Added by ${l.author}` : l.provider].filter(Boolean).join(' · ')}</P>
        <View style={{ height: space.md }} />
        {l.odometer ? <P>Odometer: {Number(l.odometer).toLocaleString('en-AU')} km</P> : null}
        {l.cost ? <P>Cost: {money(l.cost)}</P> : null}
        {l.notes ? <P style={{ marginTop: space.sm }}>{l.notes}</P> : null}
        {(l.files ?? []).map((f: any, i: number) => (
          <Button key={i} title={String(f.name || `Attachment ${i + 1}`)} kind="plain" icon="attach" busy={busy === `f${i}`} onPress={() => openFile(f, i)} />
        ))}
      </Card>

      {isOwner && l.status === 'pending' ? (
        <Card>
          <H2>Is this right?</H2>
          <P muted style={{ marginBottom: space.md }}>{l.author} added this entry. It only goes into your logbook once you accept it.</P>
          <Button title="Accept entry" icon="checkmark" onPress={() => review('accept')} busy={busy === 'accept'} />
          <Button title="Decline" kind="outline" onPress={() => review('decline')} busy={busy === 'decline'} />
        </Card>
      ) : null}
      {isOwner && !l.by_mechanic ? <Button title="Delete this entry" kind="plain" onPress={remove} /> : null}
    </Screen>
  );
}
