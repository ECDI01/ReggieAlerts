import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { HumanCheck } from '../components/HumanCheck';
import { Btn, Chips, Field, FormError, Note, Plate, Screen, Toggle } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { C, F, S } from '../lib/theme';

export default function Message() {
  const { rego = '', state = '', car = '' } = useLocalSearchParams<{ rego: string; state: string; car?: string }>();
  const { config, user } = useSession();
  const types = useMemo(() => Object.entries(config?.message_types ?? {}).map(([value, label]) => ({ value, label })), [config]);
  const [type, setType] = useState('');
  const [body, setBody] = useState('');
  const [showName, setShowName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [check, setCheck] = useState(false);
  const started = useRef(Date.now());

  const pick = (t: string) => {
    const starters = config?.message_starters ?? {};
    const was = starters[type] ?? '';
    if (!body.trim() || body === was) setBody(starters[t] ?? '');
    setType(t);
  };

  const send = async (cf_token?: string) => {
    if (!type) return setErr('Choose what the message is about.');
    if (body.trim().length < 10) return setErr('Please write a little more detail (at least 10 characters).');
    if (!user && config?.human_check && !cf_token) return setCheck(true);
    setErr('');
    setBusy(true);
    try {
      await api.post('message', { rego, state, type, body, show_name: user && showName ? 1 : 0, started: started.current, cf_token });
      router.replace({ pathname: '/sent', params: { rego, state } });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Message the owner" back footer={<Btn label="Send message" icon="send" busy={busy} onPress={() => send()} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
        <Plate rego={rego} state={state} />
        {car ? <Text style={{ flex: 1, fontSize: F.body, fontWeight: '700', color: C.text }}>{car}</Text> : null}
      </View>

      <Chips label="What's it about?" options={types} value={type ? [type] : []} onChange={(v) => v[0] && pick(v[0])} />

      <Field label="Your message" value={body} onChangeText={setBody} multiline maxLength={1000} placeholder="Say what you saw, and where." hint="Don't include your phone number or address." />

      {user ? (
        <Toggle label="Show my username" hint={showName ? `The owner sees it's from ${user.username}.` : 'Off: the owner sees "From a registered member".'} value={showName} onChange={setShowName} />
      ) : (
        <Note>The owner won't see who sent this. They can't reply to you, so include everything they need to know.</Note>
      )}

      <FormError message={err} />

      {config?.human_check ? (
        <HumanCheck
          url={config.human_check}
          open={check}
          onClose={() => setCheck(false)}
          onToken={(t) => {
            setCheck(false);
            send(t);
          }}
        />
      ) : null}
    </Screen>
  );
}
