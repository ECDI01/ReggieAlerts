import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Badge, Button, Card, Empty, Field, H2, Loading, Notice, P, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money, niceDate } from '../lib/helpers';
import { openPage, pageLink } from '../lib/links';
import { useLoad } from '../lib/useLoad';
import { colors, space } from '../lib/theme';

const STAGE: Record<string, string> = { live: 'Open now', upcoming: 'Coming soon', closed: 'Closed', drawn: 'Drawn', delivered: 'Prize delivered' };

export default function Draws() {
  const { user, config } = useAuth();
  const { data, loading, error, reload, refresh, refreshing } = useLoad(() => api.get('draws'));
  const items: any[] = data?.items ?? [];
  const [open, setOpen] = useState<number | null>(null);
  const [first, setFirst] = useState(String(user?.first_name ?? ''));
  const [email, setEmail] = useState(String(user?.email ?? ''));
  const [ok18, setOk18] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const enter = async (id: number) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post(`draws/${id}/enter`, { first_name: first, email, draw_confirm: 1 });
      setMsg({ kind: 'ok', text: r?.message ?? "You're in. Good luck!" });
      setOpen(null);
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: 'Prize draws' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      {loading ? <Loading /> : null}
      {error ? <Notice text={error} onRetry={reload} /> : null}
      {!loading && !items.length ? <Empty icon="gift-outline" title="No draws right now" text="Check back soon." /> : null}
      {items.map((d) => (
        <Card key={d.id}>
          <Badge text={STAGE[d.stage] ?? d.stage} kind={d.stage === 'live' ? 'ok' : 'dark'} />
          <H2 style={{ marginTop: space.sm }}>{d.title}</H2>
          {d.total ? <P style={{ fontWeight: '700' }}>Prizes worth {money(d.total)}</P> : null}
          {(d.prizes ?? []).map((p: any, i: number) => (
            <P key={i} muted>• {p.qty > 1 ? `${p.qty} × ` : ''}{p.description}</P>
          ))}
          <P muted style={{ marginTop: 6 }}>{d.stage === 'live' ? `Closes ${niceDate(d.ends)} · drawn ${niceDate(d.draw)}` : `Drawn ${niceDate(d.draw)}`}</P>
          {d.winner ? <P style={{ marginTop: 6 }}>Winner: {d.winner}</P> : null}
          {d.kind !== 'visitors' && d.stage === 'live' ? (
            <P muted style={{ marginTop: 6 }}>Members are entered by helping out, like messaging an owner or reporting a sighting. Opt in when you do.</P>
          ) : null}
          {d.open ? (
            open === d.id ? (
              <>
                <Field label="First name" value={first} onChangeText={setFirst} />
                <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                <Pressable onPress={() => setOk18(!ok18)} style={{ flexDirection: 'row', gap: 10, marginBottom: space.md }}>
                  <Ionicons name={ok18 ? 'checkbox' : 'square-outline'} size={22} color={colors.magenta} />
                  <Text style={{ flex: 1, color: colors.text }}>I'm 18 or over, live in Australia and agree to the draw terms.</Text>
                </Pressable>
                <Button title="Enter the draw" busy={busy} disabled={!ok18 || !first || !email} onPress={() => enter(d.id)} />
                <Button title="Cancel" kind="plain" onPress={() => setOpen(null)} />
              </>
            ) : (
              <Button title="Enter" onPress={() => setOpen(d.id)} />
            )
          ) : null}
          <Button title="Terms" kind="plain" onPress={() => openPage(`${pageLink(config, 'draws') ?? ''}${pageLink(config, 'draws')?.includes('?') ? '&' : '?'}draw=${d.id}`)} />
        </Card>
      ))}
    </Screen>
  );
}
