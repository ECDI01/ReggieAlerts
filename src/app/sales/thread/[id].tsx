import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, Loading, Notice, HeadingBar } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { ago } from '../../../lib/helpers';
import { useLoad } from '../../../lib/useLoad';
import { colors, radius, space } from '../../../lib/theme';

export default function SaleThread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshMe } = useAuth();
  const { data, loading, error, reload } = useLoad(async () => {
    const r = await api.get(`sale-threads/${id}`);
    refreshMe();
    return r;
  }, [id]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  if (loading) return <Loading />;
  if (error || !data) return <Notice text={error ?? 'Not found'} onRetry={reload} />;
  const thread = data;
  const messages: any[] = data.messages ?? [];

  const block = () =>
    Alert.alert('Block this buyer?', "They won't be able to message you about this car again.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: () => api.post(`sale-threads/${id}`, { action: 'block' }).then(() => router.back()).catch((e) => setSendError(errorText(e))) },
    ]);

  const send = async () => {
    setBusy(true);
    setSendError(null);
    try {
      await api.post(`sale-threads/${id}`, { body: text });
      setText('');
      reload();
    } catch (e) {
      setSendError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: `${thread.role === 'selling' ? 'Selling' : 'Buying'}: ${thread.title ?? 'car'}` }} />
      <HeadingBar tone="black" text={`${thread.role === 'selling' ? 'Selling' : 'Buying'}: ${thread.title ?? 'car'}`} style={{ marginBottom: 0 }} />
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <Text style={{ color: colors.muted, marginBottom: space.md, textAlign: 'center' }}>
          {thread.with ? `Chat with ${thread.with}` : ''}{thread.price ? ` · ${thread.price}` : ''}
        </Text>
        {messages.map((m: any, i: number) => {
          const mine = !!m.mine;
          return (
            <View
              key={String(m.id ?? i)}
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                backgroundColor: mine ? colors.magenta : colors.white,
                borderWidth: mine ? 0 : 1,
                borderColor: colors.line,
                borderRadius: radius.lg,
                padding: space.md,
                maxWidth: '85%',
                marginBottom: space.sm,
              }}
            >
              <Text style={{ color: mine ? colors.white : colors.text, fontSize: 15 }}>{String(m.body ?? '')}</Text>
              <Text style={{ color: mine ? 'rgba(255,255,255,0.75)' : colors.muted, fontSize: 11, marginTop: 4 }}>{ago(m.at)}</Text>
            </View>
          );
        })}
      </ScrollView>
      {thread.blocked ? (
        <View style={{ padding: space.md, backgroundColor: colors.white }}>
          <Text style={{ color: colors.muted, textAlign: 'center' }}>This conversation is closed.</Text>
        </View>
      ) : (
      <View style={{ padding: space.md, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line }}>
        {sendError ? <Notice text={sendError} /> : null}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Write a message"
            placeholderTextColor={colors.muted}
            multiline
            style={{ flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 10, maxHeight: 120, fontSize: 15 }}
          />
          <Button title="Send" onPress={send} busy={busy} disabled={!text.trim()} style={{ marginBottom: 0 }} />
        </View>
        {thread.role === 'selling' ? (
          <Text onPress={block} style={{ color: colors.danger, textAlign: 'center', marginTop: 8, fontSize: 13 }}>Block this buyer</Text>
        ) : null}
      </View>
      )}
    </KeyboardAvoidingView>
  );
}
