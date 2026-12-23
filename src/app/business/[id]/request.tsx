import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { ConfirmEmail } from '../../../components/ConfirmEmail';
import { Btn, Chips, Field, FormError, Note, Screen, Select } from '../../../components/ui';
import { api, ApiError, errorText } from '../../../lib/api';
import { carName } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F } from '../../../lib/theme';
import type { Biz } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

const WHEN = ['As soon as possible', 'This week', 'Next week', 'Weekday mornings', 'Weekday afternoons', 'Saturday', 'I\'m flexible'];

export default function Request() {
  const { id, kind: k } = useLocalSearchParams<{ id: string; kind?: string }>();
  const kind = k === 'message' ? 'message' : 'quote';
  const { me, user } = useSession();
  const { data: b } = useLoad(() => api.get<Biz>(`directory/${id}`), [id]);
  const cars = me?.vehicles ?? [];
  const [car, setCar] = useState(cars[0] ? String(cars[0].id) : '');
  const [service, setService] = useState('');
  const [whenPref, setWhen] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async () => {
    if (message.trim().length < 5) return setErr('Please add a few words about what you need.');
    setBusy(true);
    setErr('');
    try {
      const r = await api.post<{ thread: number }>(`biz/${id}/request`, { kind, service, message: message.trim(), when: whenPref, vehicle_id: car ? parseInt(car, 10) : 0 });
      router.replace({ pathname: '/messages/biz/[id]', params: { id: String(r.thread) } });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'oa_no_inbox' && user) {
        // Older listings without a Reggie inbox: send it as an email enquiry instead.
        try {
          const v = cars.find((x) => String(x.id) === car);
          await api.post(`directory/${id}/enquiry`, { kind, name: user.username, email: user.email, message: message.trim(), service, preferred: whenPref, vehicle: v ? `${v.rego} ${carName(v)}` : '' });
          setErr('');
          router.back();
          return;
        } catch (e2) {
          setErr(errorText(e2));
        }
      } else setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={kind === 'quote' ? 'Ask for a quote' : 'Send a message'} back footer={<Btn label={kind === 'quote' ? 'Send quote request' : 'Send message'} icon="send" busy={busy} onPress={send} />}>
      <ConfirmEmail />
      {b ? <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>{b.name}</Text> : null}
      <Note>The business only sees your username. They reply in Messages{kind === 'quote' ? ', with a price and times you can pick from' : ''}.</Note>
      {cars.length ? (
        <Select label="Which car?" value={car} options={[...cars.map((v) => ({ value: String(v.id), label: `${v.rego} · ${carName(v)}` })), { value: '', label: 'Not about one of my cars' }]} onChange={setCar} />
      ) : null}
      {b?.services?.length ? <Chips label="What do you need?" options={b.services} value={service ? [service] : []} onChange={(v) => setService(v[0] ?? '')} /> : <Field label="What do you need?" value={service} onChangeText={setService} placeholder="e.g. Logbook service" optional />}
      {kind === 'quote' ? <Chips label="When suits you?" options={WHEN} value={whenPref ? [whenPref] : []} onChange={(v) => setWhen(v[0] ?? '')} /> : null}
      <View>
        <Field label="Details" value={message} onChangeText={setMessage} multiline maxLength={2000} placeholder={kind === 'quote' ? 'e.g. Due for the 60,000 km service. Brakes squeal a little too.' : 'Write your message'} hint="No links, and don't include your phone number." />
      </View>
      <FormError message={err} />
    </Screen>
  );
}
