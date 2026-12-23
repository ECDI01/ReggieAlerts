import React, { useState } from 'react';
import { Text } from 'react-native';
import { api, errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { C, F } from '../lib/theme';
import { Btn, Note } from './ui';

/** Shown until the member clicks the link in their confirmation email. */
export function ConfirmEmail() {
  const { user, refreshMe } = useSession();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user || user.email_confirmed) return null;
  return (
    <Note kind="warn" title="Please confirm your email">
      <Text style={{ fontSize: F.small, color: C.text, lineHeight: 19 }}>
        {msg || `We sent a link to ${user.email}. Until you click it you can't send messages or reviews.`}
      </Text>
      <Btn
        small
        kind="line"
        label="Send the link again"
        busy={busy}
        style={{ alignSelf: 'flex-start', marginTop: 6 }}
        onPress={async () => {
          setBusy(true);
          try {
            const r = await api.post<{ message?: string }>('me/confirm-email');
            setMsg(r?.message || 'Sent. Check your inbox and spam folder.');
            refreshMe();
          } catch (e) {
            setMsg(errorText(e));
          } finally {
            setBusy(false);
          }
        }}
      />
    </Note>
  );
}
