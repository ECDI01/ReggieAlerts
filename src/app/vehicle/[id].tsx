import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, View } from 'react-native';
import { Badge, Button, Card, H2, Loading, Notice, P, Plate, Row, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cache } from '../../lib/cache';
import { downloadAndShare } from '../../lib/download';
import { money, niceDate } from '../../lib/helpers';
import { useLoad } from '../../lib/useLoad';
import { colors, radius, space } from '../../lib/theme';

function statusBadge(s: string) {
  if (s === 'pending') return <Badge text="Needs your OK" kind="magenta" />;
  if (s === 'declined') return <Badge text="Declined" kind="danger" />;
  return undefined;
}

export default function VehicleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, refreshMe } = useAuth();
  const v = (me?.vehicles ?? []).find((x: any) => String(x.id) === String(id));
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState('');

  const { data, loading, error, refresh, refreshing, reload } = useLoad(async () => {
    refreshMe();
    const [logs, reminders, mechanics, stats] = await Promise.all([
      api.get(`vehicles/${id}/logs`).catch(() => ({ logs: [] })),
      api.get(`vehicles/${id}/reminders`).catch(() => ({ reminders: [] })),
      api.get(`vehicles/${id}/mechanics`).catch(() => ({ access: [] })),
      api.get(`vehicles/${id}/stats`).catch(() => null),
    ]);
    return { logs: logs.logs ?? [], reminders: reminders.reminders ?? [], access: mechanics.access ?? [], stats };
  }, [id]);

  if (!v) return <Loading />;
  if (loading) return <Loading />;
  if (error || !data) return <Screen><Notice text={error ?? 'Not found'} onRetry={reload} /></Screen>;
  const { logs, reminders, access, stats } = data;
  const pending = logs.filter((l: any) => l.status === 'pending');

  const pdf = async () => {
    setBusy('pdf');
    try {
      await downloadAndShare(`vehicles/${id}/logbook-pdf`, `Logbook-${v.rego}.pdf`);
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const verify = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (r.canceled || !r.assets?.[0]) return;
    setBusy('verify');
    try {
      const a = r.assets[0];
      const res = await api.form(`vehicles/${id}/verify`, { note: '' }, [['document', { uri: a.uri, name: a.fileName ?? 'rego.jpg', type: a.mimeType ?? 'image/jpeg' }]]);
      setMsg({ kind: 'ok', text: res?.message ?? "Thanks. We'll check your rego renewal and let you know." });
      refreshMe();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const access_ = (a: any, action: 'approve' | 'decline' | 'revoke') => {
    const go = async () => {
      try {
        await api.post(`mechanic-access/${a.id}`, { action });
        reload();
      } catch (e) {
        setMsg({ kind: 'error', text: errorText(e) });
      }
    };
    if (action === 'revoke') {
      Alert.alert('Remove this business\'s access?', 'Records they already added stay in your history.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: go },
      ]);
    } else go();
  };

  const reminderTap = (r: any) =>
    Alert.alert(String(r.title), r.due_date ? `Due ${niceDate(r.due_date)}` : r.due_odometer ? `Due at ${r.due_odometer} km` : undefined, [
      { text: 'Close', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => api.post(`reminders/${r.id}`, { action: 'delete' }).then(reload).catch((e) => setMsg({ kind: 'error', text: errorText(e) })) },
      { text: r.repeat_months ? 'Done (schedule next)' : 'Done', onPress: () => api.post(`reminders/${r.id}`, { action: 'done' }).then(reload).catch((e) => setMsg({ kind: 'error', text: errorText(e) })) },
    ]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: [v.make, v.model].filter(Boolean).join(' ') || v.rego }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}

      <Card style={v.stolen ? { borderColor: colors.danger, borderWidth: 2 } : undefined}>
        {v.photo ? <Image source={{ uri: v.photo }} style={{ width: '100%', height: 180, borderRadius: radius.md, marginBottom: space.md }} /> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <Plate text={`${v.rego} · ${v.state}`} />
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {v.stolen ? <Badge text="Stolen" kind="danger" /> : null}
            {v.verified ? <Badge text="Verified" kind="ok" /> : null}
          </View>
        </View>
        <P muted style={{ marginTop: space.sm }}>{[v.year, v.colour, v.make, v.model].filter(Boolean).join(' · ')}</P>
        {v.status !== 'active' ? (
          <Notice kind="warn" text={v.review_note ? `We need your latest rego renewal: ${v.review_note}` : 'Someone else has registered this plate too. Upload your latest rego renewal so we can confirm it is yours.'} />
        ) : null}
        {stats ? (
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
            {[
              ['Odometer', stats.latest_odometer ? `${Number(stats.latest_odometer).toLocaleString('en-AU')} km` : ''],
              ['Spent', stats.total_spend ? money(stats.total_spend) : ''],
              ['Fuel use', stats.l_per_100km ? `${stats.l_per_100km} L/100km` : ''],
            ]
              .filter(([, val]) => val)
              .map(([k, val]) => (
                <View key={k} style={{ flex: 1, backgroundColor: colors.page, borderRadius: radius.md, padding: space.sm }}>
                  <P muted style={{ fontSize: 12 }}>{k}</P>
                  <P style={{ fontWeight: '800' }}>{val}</P>
                </View>
              ))}
          </View>
        ) : null}
      </Card>

      {access.some((a: any) => a.status === 'requested') ? (
        <Card style={{ borderColor: colors.magenta, borderWidth: 2 }}>
          <H2>A business wants to add to your logbook</H2>
          {access
            .filter((a: any) => a.status === 'requested')
            .map((a: any) => (
              <View key={a.id} style={{ marginTop: space.sm }}>
                <P style={{ fontWeight: '700' }}>{a.workshop}</P>
                {a.note ? <P muted>"{a.note}"</P> : null}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  <Button style={{ flex: 1 }} title="Allow" onPress={() => access_(a, 'approve')} />
                  <Button style={{ flex: 1 }} title="Decline" kind="outline" onPress={() => access_(a, 'decline')} />
                </View>
              </View>
            ))}
          <P muted style={{ fontSize: 13 }}>They can only add records once you allow them, and nothing goes in your logbook until you accept it.</P>
        </Card>
      ) : null}

      {pending.length ? <Notice kind="info" text={`${pending.length} logbook ${pending.length === 1 ? 'entry is' : 'entries are'} waiting for you to accept.`} /> : null}

      <H2>Logbook</H2>
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: space.md }}>
        {logs.length === 0 ? <Row title="No logbook entries yet" sub="Add a service yourself, or let your mechanic add it." /> : null}
        {logs.slice(0, 30).map((l: any) => (
          <Row
            key={String(l.id)}
            icon="document-text-outline"
            title={String(l.type || 'Service')}
            sub={[niceDate(l.date), l.by_mechanic ? l.author : l.provider, l.odometer ? `${l.odometer} km` : ''].filter(Boolean).join(' · ')}
            right={statusBadge(l.status)}
            onPress={() => {
              cache.set(`log-${l.id}`, l);
              router.push({ pathname: '/log/[id]', params: { id: String(l.id), vid: String(id) } });
            }}
          />
        ))}
      </View>
      <Button title="Add logbook entry" kind="outline" icon="add" onPress={() => router.push({ pathname: '/vehicle/log-form', params: { vid: String(id) } })} />
      <Button title="Download logbook PDF" kind="dark" icon="download-outline" busy={busy === 'pdf'} onPress={pdf} />

      <H2 style={{ marginTop: space.lg }}>Reminders</H2>
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: space.md }}>
        {reminders.length === 0 ? <Row title="No reminders" sub="Rego, service, insurance: we'll nudge you." /> : null}
        {reminders.map((r: any) => (
          <Row
            key={String(r.id)}
            icon="alarm-outline"
            title={String(r.title)}
            sub={[r.due_date ? niceDate(r.due_date) : '', r.due_odometer ? `${r.due_odometer} km` : '', r.repeat_months ? `every ${r.repeat_months} months` : ''].filter(Boolean).join(' · ')}
            onPress={() => reminderTap(r)}
          />
        ))}
      </View>
      <Button title="Add reminder" kind="outline" icon="add" onPress={() => router.push({ pathname: '/vehicle/reminder', params: { vid: String(id) } })} />

      <H2 style={{ marginTop: space.lg }}>More</H2>
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: space.md }}>
        <Row icon="water-outline" title="Fuel" sub="Fill-ups and running costs" onPress={() => router.push({ pathname: '/vehicle/fuel', params: { vid: String(id) } })} />
        <Row icon="pricetag-outline" title="Sell this car" sub="List it with its Reggie service history" onPress={() => router.push({ pathname: '/vehicle/sell', params: { vid: String(id) } })} />
        <Row
          icon={v.stolen ? 'shield-checkmark-outline' : 'warning-outline'}
          title={v.stolen ? 'Stolen report' : 'Report stolen'}
          sub={v.stolen ? 'Update the report or mark it found' : 'Alert people to look out for it'}
          onPress={() => router.push({ pathname: '/vehicle/stolen', params: { vid: String(id) } })}
        />
        {!v.verified ? <Row icon="checkmark-done-outline" title={v.status !== 'active' ? 'Upload rego renewal' : 'Get a Verified badge'} sub="Photo of your latest rego renewal" onPress={verify} /> : null}
        <Row icon="create-outline" title="Edit car details" onPress={() => router.push({ pathname: '/vehicle/form', params: { id: String(id) } })} />
      </View>

      {access.some((a: any) => a.status === 'approved') ? (
        <>
          <H2 style={{ marginTop: space.lg }}>Businesses that can add to this logbook</H2>
          <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
            {access
              .filter((a: any) => a.status === 'approved')
              .map((a: any) => (
                <Row key={String(a.id)} icon="construct-outline" title={String(a.workshop)} sub="Tap to remove access" onPress={() => access_(a, 'revoke')} />
              ))}
          </View>
        </>
      ) : null}
      {busy === 'verify' ? <Loading text="Uploading…" /> : null}
    </Screen>
  );
}
