import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { colors, space } from '../lib/theme';
import { Button } from './ui';

/**
 * Shown until the member confirms their email. A confirmed email is how an account
 * can be identified if it's misused, so it's needed before contacting anyone.
 */
export function ConfirmEmail() {
  const { user, me } = useAuth();
  const u: any = me?.user ?? user;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (!u || u.email_confirmed !== false) return null;
  const send = async () => {
    setBusy(true);
    try {
      const r: any = await api.post('me/confirm-email', {});
      setMsg(String(r?.message ?? 'Sent. Check your email.'));
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ backgroundColor: colors.charcoal, padding: space.lg, marginBottom: space.md, gap: space.sm }}>
      <Text style={{ color: colors.white, fontSize: 16, fontWeight: '800' }}>Please confirm your email</Text>
      <Text style={{ color: '#DDDDDD', fontSize: 14, lineHeight: 20 }}>
        You need to before you can send messages. We'll email a link to {String(u.email ?? 'your email address')}.
      </Text>
      {msg ? <Text style={{ color: colors.white, fontSize: 14, fontWeight: '700' }}>{msg}</Text> : null}
      <Button title="Send confirmation link" compact busy={busy} onPress={send} style={{ marginBottom: 0 }} />
    </View>
  );
}
