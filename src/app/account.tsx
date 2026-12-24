import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { SignInPrompt } from '../components/SignInPrompt';
import { Btn, Card, ErrorBox, Field, FormError, Icon, Item, Loading, Note, Screen, Section, Select } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { C, F, S } from '../lib/theme';
import { useLoad } from '../lib/useLoad';

type Avatar = { username: string; current: string; vehicle: number; options: { id: number; label: string; photo: string }[] };
type Safety = { paused: boolean; paused_until: string | null; blocked: number };

const PAUSE = [
  { value: '24h', label: 'For 24 hours' },
  { value: '7d', label: 'For 7 days' },
  { value: '30d', label: 'For 30 days' },
  { value: 'on', label: 'Until I turn them back on' },
];

export default function Account() {
  const { user, refreshMe } = useSession();
  const av = useLoad<Avatar | null>(() => (user ? api.get('me/avatar') : Promise.resolve(null)), [user?.username]);
  const safety = useLoad<Safety | null>(() => (user ? api.get('inbox/safety') : Promise.resolve(null)), [user?.username]);
  const [name, setName] = useState(user?.username ?? '');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [pause, setPause] = useState('24h');

  if (!user)
    return (
      <Screen back title="Account settings">
        <SignInPrompt icon="user" title="Your account" body="Sign in to change your username, your profile car and message settings." next="/account" />
      </Screen>
    );

  const saveName = async () => {
    setErr('');
    setBusy('name');
    try {
      await api.post('me', { username: name.trim() });
      await refreshMe();
      av.reload();
      Alert.alert('Saved', 'Your username has been changed.');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };
  const pick = async (vehicle: number) => {
    setBusy('av' + vehicle);
    try {
      await api.post('me/avatar', { vehicle });
      await av.reload();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const safe = async (body: Record<string, unknown>) => {
    setBusy('safe');
    try {
      await api.post('inbox/safety', body);
      await safety.reload();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };

  const s = safety.data;
  const until = s?.paused_until === 'indefinite' ? 'until you turn them back on' : s?.paused_until ? `until ${new Date(s.paused_until).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : '';

  return (
    <Screen back title="Account settings">
      <Section title="Username">
        <Field label="Username" value={name} onChangeText={setName} autoCapitalize="none" autoCorrect={false} maxLength={20} hint="3 to 20 letters or numbers. This is the only name other people see." />
        <FormError message={err} />
        <Btn label="Save username" busy={busy === 'name'} disabled={name.trim() === user.username} onPress={saveName} />
        <Text style={{ fontSize: F.small, color: C.sub }}>Email: {user.email}</Text>
      </Section>

      <Section title="Profile picture">
        <Text style={{ fontSize: F.small, color: C.sub }}>In groups, people see a photo of one of your cars and your username. Never your rego or real name.</Text>
        {av.loading && !av.data ? <Loading /> : null}
        {av.error ? <ErrorBox message={av.error} onRetry={av.reload} /> : null}
        {av.data ? (
          av.data.options.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
              {av.data.options.map((o) => {
                const on = av.data!.vehicle === o.id;
                return (
                  <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o.label} onPress={() => pick(o.id)} style={({ pressed }) => ({ width: 104, gap: 4, padding: 4, borderWidth: 2, borderColor: on ? C.red : C.line, backgroundColor: pressed ? C.hover : C.white })}>
                    <Image source={{ uri: o.photo }} style={{ width: '100%', aspectRatio: 1, backgroundColor: C.hover }} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: C.text }} numberOfLines={2}>
                      {o.label}
                    </Text>
                    {on ? (
                      <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: C.red, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name="check" size={14} color={C.white} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
              {av.data.vehicle ? (
                <Pressable accessibilityRole="radio" accessibilityState={{ checked: false }} onPress={() => pick(0)} style={({ pressed }) => ({ width: 104, minHeight: 104, alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 2, borderColor: C.line, backgroundColor: pressed ? C.hover : C.white })}>
                  <Text style={{ fontSize: 28, fontWeight: '900', color: C.text }}>{user.username.slice(0, 1).toUpperCase()}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: C.sub }}>Initial only</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <Note>Add a photo to one of your cars in your garage, then come back to use it here.</Note>
          )
        ) : null}
      </Section>

      <Section title="Messages about your cars">
        {s ? (
          <Card>
            {s.paused ? (
              <>
                <Text style={{ fontWeight: '900', color: C.red }}>Messages are paused {until}.</Text>
                <Text style={{ fontSize: F.small, color: C.sub }}>People can't send new messages about your cars until then. Stolen car alerts still work.</Text>
                <Btn label="Turn messages back on" busy={busy === 'safe'} onPress={() => safe({ pause: 'off' })} />
              </>
            ) : (
              <>
                <Text style={{ fontWeight: '800', color: C.text }}>Getting too many messages, or unwanted ones?</Text>
                <Text style={{ fontSize: F.small, color: C.sub }}>Pause new messages about your cars for a while.</Text>
                <Select label="Pause messages" value={pause} options={PAUSE} onChange={setPause} />
                <Btn kind="black" icon="pause" label="Pause messages" busy={busy === 'safe'} onPress={() => safe({ pause })} />
              </>
            )}
            {s.blocked ? (
              <>
                <Text style={{ fontSize: F.small, color: C.text }}>You've blocked {s.blocked} sender{s.blocked === 1 ? '' : 's'}.</Text>
                <Btn kind="line" label="Unblock everyone" onPress={() => Alert.alert('Unblock everyone?', 'People you blocked will be able to message you about your cars again.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Unblock', onPress: () => safe({ unblock_all: 1 }) }])} />
              </>
            ) : null}
          </Card>
        ) : safety.loading ? (
          <Loading />
        ) : null}
      </Section>

      <Section title="More">
        <View>
          <Item icon="bell" title="Notifications" onPress={() => router.push('/notifications')} />
          <Item icon="trash-2" title="Delete my account" onPress={() => router.push('/delete-account')} />
        </View>
      </Section>
    </Screen>
  );
}
