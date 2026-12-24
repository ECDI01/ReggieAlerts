import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Btn, Note, Screen } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { C, F, S } from '../../../lib/theme';

type Result = { ok: boolean; message: string; already?: boolean; code: string };

export default function GmCheckin() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');
  const [last, setLast] = useState<Result | null>(null);

  const check = async (undo = false) => {
    const c = (undo ? (last?.code ?? '') : code).trim().toUpperCase();
    if (!c) return;
    setBusy(undo ? 'undo' : 'go');
    try {
      const r = await api.post<{ message: string; already?: boolean }>(`groups/manage/${gid}/checkin`, { code: c, undo: undo ? 1 : 0 });
      setLast({ ok: true, message: r.message, already: r.already, code: c });
      if (!undo) setCode('');
    } catch (e) {
      setLast({ ok: false, message: errorText(e), code: c });
    } finally {
      setBusy('');
    }
  };

  const tone = !last ? null : !last.ok ? C.red : last.already ? '#B26A00' : '#0B7A2A';
  return (
    <Screen back title="Check in tickets">
      <Text style={{ fontSize: F.body, color: C.text }}>Type the code shown on the person's ticket.</Text>
      <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase())} autoCapitalize="characters" autoCorrect={false} autoFocus placeholder="TICKET CODE" placeholderTextColor={C.faint} returnKeyType="done" onSubmitEditing={() => check()} accessibilityLabel="Ticket code" style={{ borderWidth: 2, borderColor: C.black, backgroundColor: C.white, minHeight: 72, fontSize: 32, fontWeight: '900', letterSpacing: 4, textAlign: 'center', color: C.text }} />
      <Btn icon="check" label="Check in" busy={busy === 'go'} onPress={() => check()} />
      {last ? (
        <View style={{ backgroundColor: C.white, borderWidth: 3, borderColor: tone!, padding: S.lg, gap: S.sm }} accessibilityLiveRegion="polite">
          <Text style={{ fontSize: F.large, fontWeight: '900', color: tone! }}>{!last.ok ? 'Not found' : last.already ? 'Already checked in' : 'Checked in'}</Text>
          <Text style={{ fontSize: F.body, color: C.text }}>{last.message}</Text>
          {last.ok && !last.already && !last.message.startsWith('Check-in undone') ? <Btn small kind="line" label="Undo this check-in" busy={busy === 'undo'} onPress={() => check(true)} style={{ alignSelf: 'flex-start' }} /> : null}
        </View>
      ) : null}
      <Note>Each code can only be checked in once, so screenshots can't be used twice.</Note>
    </Screen>
  );
}
