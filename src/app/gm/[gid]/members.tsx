import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Share, Text, View } from 'react-native';
import { Btn, Card, ErrorBox, Field, FormError, Loading, Screen, Section, Select, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';
import type { GmOverview } from '../../../lib/gm';

type Member = { id: number; name: string; role: string; joined: string; role_label: string; membership: string; lapsed: boolean; owner: boolean };
type Res = { items: Member[]; total: number; invites: { id: number; name: string }[]; group: GmOverview['group'] & { invite_link: string; access: string; membership: string } };

export default function GmMembers() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<Res>(() => api.get(`groups/manage/${gid}/members`), [gid]);
  const ov = useLoad<GmOverview>(() => api.get(`groups/manage/${gid}`), [gid]);
  const [who, setWho] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const act = async (m: Member, body: Record<string, string>) => {
    setBusy(`${m.id}`);
    try {
      const r = await api.post<{ message?: string }>(`groups/manage/${gid}/member/${m.id}`, body);
      if (r.message) Alert.alert('Members', r.message);
      await reload();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const invite = async () => {
    setErr('');
    if (!who.trim()) return;
    setBusy('inv');
    try {
      const r = await api.post<{ message: string }>(`groups/manage/${gid}/invite`, { username: who.trim() });
      setWho('');
      Alert.alert('Invite sent', r.message);
      await reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };

  const roles = ov.data ? [{ value: 'member', label: 'Member' }, ...Object.entries(ov.data.roles).map(([value, r]) => ({ value, label: r.label }))] : [];
  const canRoles = !!ov.data?.perms.includes('roles');
  const paid = data?.group.membership === 'paid';

  return (
    <Screen back title="Members" refreshing={refreshing} onRefresh={pull}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data ? (
        <>
          <Section title="Invite someone">
            <Field label="Their Reggie username" value={who} onChangeText={setWho} autoCapitalize="none" autoCorrect={false} />
            <FormError message={err} />
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Btn icon="user-plus" label="Send invite" busy={busy === 'inv'} onPress={invite} style={{ flex: 1 }} />
              {data.group.invite_link ? <Btn kind="line" icon="share-2" label="Share link" onPress={() => Share.share({ message: `Join ${data.group.name} on Reggie Alerts: ${data.group.invite_link}` })} style={{ flex: 1 }} /> : null}
            </View>
            {data.invites.length ? <Text style={{ fontSize: F.small, color: C.sub }}>Waiting: {data.invites.map((i) => i.name).join(', ')}</Text> : null}
          </Section>
          <Section title={`${data.total} member${data.total === 1 ? '' : 's'}`}>
            {data.items.map((m) => (
              <Card key={m.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{m.name}</Text>
                  <Tag label={m.role_label.toUpperCase()} kind={m.owner ? 'red' : m.role === 'member' ? 'line' : 'black'} />
                  {m.lapsed ? <Tag label="LAPSED" /> : null}
                </View>
                <Text style={{ fontSize: F.small, color: C.sub }}>
                  Joined {m.joined} · {m.membership}
                </Text>
                {!m.owner ? (
                  <View style={{ gap: S.sm }}>
                    {canRoles && roles.length ? <Select label="Role" value={m.role} options={roles} onChange={(v) => act(m, { act: 'role', role: v })} /> : null}
                    <View style={{ flexDirection: 'row', gap: S.sm }}>
                      {paid ? <Btn small kind="line" label="Mark as paid" busy={busy === `${m.id}`} onPress={() => act(m, { act: 'paid' })} /> : null}
                      <Btn
                        small
                        kind="ghost"
                        label="Remove"
                        onPress={() =>
                          Alert.alert(`Remove ${m.name}?`, 'They can ask to join again later unless the group is invite only.', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Remove', style: 'destructive', onPress: () => act(m, { act: 'remove' }) },
                          ])
                        }
                      />
                    </View>
                  </View>
                ) : null}
              </Card>
            ))}
          </Section>
        </>
      ) : null}
    </Screen>
  );
}
