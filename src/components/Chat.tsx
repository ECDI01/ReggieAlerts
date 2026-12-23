import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F } from '../lib/theme';
import { Icon } from './ui';

/** A chat bubble. Mine on the right in black, theirs on the left in white. */
export function Bubble({ mine, body, meta }: { mine: boolean; body: string; meta?: string }) {
  return (
    <View style={[s.wrap, mine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
      <View style={[s.bubble, mine ? s.mine : s.theirs]}>
        <Text style={{ fontSize: F.body, lineHeight: 21, color: mine ? C.white : C.text }}>{body}</Text>
      </View>
      {meta ? <Text style={s.meta}>{meta}</Text> : null}
    </View>
  );
}

export function SystemLine({ text }: { text: string }) {
  return <Text style={{ textAlign: 'center', fontSize: F.small, color: C.sub, paddingVertical: 4 }}>{text}</Text>;
}

/** The reply box at the bottom of a chat. */
export function Composer({ onSend, placeholder = 'Write a message', disabled }: { onSend: (text: string) => Promise<void>; placeholder?: string; disabled?: string }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  if (disabled) return <Text style={{ fontSize: F.small, color: C.sub, textAlign: 'center' }}>{disabled}</Text>;
  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    try {
      await onSend(t);
      setText('');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
      <TextInput value={text} onChangeText={setText} placeholder={placeholder} placeholderTextColor={C.faint} multiline maxLength={2000} accessibilityLabel={placeholder} style={s.input} />
      <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={busy || !text.trim()} onPress={send} style={({ pressed }) => [s.send, (!text.trim() || busy) && { opacity: 0.4 }, pressed && { backgroundColor: C.redDark }]}>
        {busy ? <ActivityIndicator color={C.white} /> : <Icon name="send" color={C.white} />}
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 3 },
  bubble: { maxWidth: '84%', paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: C.black },
  theirs: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  meta: { fontSize: 11, color: C.faint, paddingHorizontal: 2 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 12, fontSize: F.body, color: C.text },
  send: { width: 48, height: 48, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
});

