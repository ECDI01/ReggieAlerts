import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { HumanCheck } from '../components/HumanCheck';
import { Btn, Field, FormError, Note, Screen, Select } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { C, F } from '../lib/theme';

const TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'account', label: 'My account or garage' },
  { value: 'stolen', label: 'Stolen vehicle' },
  { value: 'message', label: 'A message I received' },
  { value: 'business', label: 'Business listing' },
  { value: 'payments', label: 'Payments and subscriptions' },
  { value: 'sales', label: 'Cars for sale' },
  { value: 'privacy', label: 'Privacy or deleting my data' },
  { value: 'app', label: 'The app (Android or iPhone)' },
  { value: 'other', label: 'Something else' },
];

export default function Contact() {
  const { user, config } = useSession();
  const [name, setName] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [check, setCheck] = useState(false);

  const send = async (cf_token?: string) => {
    setErr('');
    if (!name.trim()) return setErr('Please add a name we can call you (a username is fine).');
    if (!email.includes('@')) return setErr('Please add your email so we can reply.');
    if (message.trim().length < 10) return setErr('Please tell us a bit more.');
    if (!user && config?.human_check && !cf_token) return setCheck(true);
    setBusy(true);
    try {
      const r = await api.post<{ message: string }>('contact', { name, email, topic, message, cf_token });
      Alert.alert('Message sent', r.message, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Contact us" footer={<Btn icon="send" label="Send message" busy={busy} onPress={() => send()} />}>
      <Text style={{ fontSize: F.body, color: C.text }}>Questions, problems or ideas? Send us a message and we'll reply by email.</Text>
      <Field label="Your name or username" value={name} onChangeText={setName} maxLength={120} autoCapitalize="none" editable={!user} />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} editable={!user} />
      <Select label="What's it about?" value={topic} options={TOPICS} onChange={setTopic} />
      <Field label="Message" value={message} onChangeText={setMessage} multiline maxLength={5000} style={{ minHeight: 160, textAlignVertical: 'top' }} />
      <FormError message={err} />
      {topic === 'stolen' ? <Note>If a crime is happening now, call 000. To report a stolen car, contact the police first.</Note> : null}
      <Note>{user ? 'Replies also show in Messages → Reggie team.' : 'We usually reply within 2 business days.'}</Note>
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
