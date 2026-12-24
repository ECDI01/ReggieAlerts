import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { SignInPrompt } from '../../../components/SignInPrompt';
import { Btn, Field, FormError, Note, Screen, Select, Toggle } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { useSession } from '../../../lib/session';
import { C, F } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

const ROLES = ['Owner', 'Manager', 'Partner', 'Staff member'];

export default function ClaimBusiness() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const biz = useLoad<{ name: string; claimable?: boolean }>(() => api.get(`directory/${id}`), [id]);
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [note, setNote] = useState('');
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!user)
    return (
      <Screen back title="Claim this business">
        <SignInPrompt icon="briefcase" title="Claim your business" body="Sign in or create a free account first. The listing then joins your account." next={`/business/${id}/claim`} />
      </Screen>
    );

  const send = async () => {
    setErr('');
    if (!email.includes('@') || !phone.trim()) return setErr('Please add the business email and phone.');
    if (!agree) return setErr('Please tick the box to confirm you own or manage this business.');
    setBusy(true);
    try {
      const r = await api.post<{ message: string }>(`directory/${id}/claim`, { email, phone, role, note, cycle, agree: 1 });
      Alert.alert('Claim sent', r.message, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Claim this business" footer={<Btn icon="check" label="Send claim" busy={busy} onPress={send} />}>
      <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{biz.data?.name ?? ''}</Text>
      <Text style={{ fontSize: F.body, color: C.text }}>Own or manage this business? Claim it to update the details, answer quote requests and take bookings.</Text>
      <Field label="Business email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <Field label="Business phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={40} hint="We may call this number to check the claim." />
      <Select label="Your role" value={role} options={ROLES} onChange={setRole} />
      <Field label="Anything that helps us check" optional value={note} onChangeText={setNote} multiline maxLength={500} style={{ minHeight: 90, textAlignVertical: 'top' }} placeholder="e.g. the ABN, or that the email is on your website" />
      <Select
        label="Plan, once it's yours"
        value={cycle}
        options={[
          { value: 'monthly', label: 'Monthly' },
          { value: 'annual', label: 'Yearly (cheaper)' },
        ]}
        onChange={(v) => setCycle(v as 'monthly' | 'annual')}
      />
      <Toggle label="I own or manage this business, and I agree to the terms." value={agree} onChange={setAgree} />
      <FormError message={err} />
      <Note>Your free days start once the claim is approved.</Note>
    </Screen>
  );
}
