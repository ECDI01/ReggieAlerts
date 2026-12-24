import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { CommentWithReplies, PostCard } from '../../components/PostCard';
import { Btn, Empty, ErrorBox, Icon, Loading, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { C, F, S } from '../../lib/theme';
import type { Comment, Post } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

export default function PostPage() {
  const { id, slug } = useLocalSearchParams<{ id: string; slug: string }>();
  // The feed endpoint gives the post in the same shape as the group page, so find it there.
  const post = useLoad<Post | null>(async () => {
    for (let page = 1; page <= 5; page++) {
      const r = await api.get<{ items: Post[]; pages: number }>(`groups/g/${slug}/feed`, { page });
      const hit = r.items.find((p) => p.id === Number(id));
      if (hit) return hit;
      if (page >= r.pages) break;
    }
    return null;
  }, [id, slug]);
  const com = useLoad<{ items: Comment[]; can_post: boolean }>(() => api.get(`groups/topic/${id}/comments`), [id]);
  const [text, setText] = useState('');
  const [to, setTo] = useState<Comment | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [shown, setShown] = useState(true);

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setErr('');
    try {
      const r = await api.post<{ removed: string }>(`groups/topic/${id}/reply`, { body: text, parent: to ? to.id : 0 });
      setText('');
      setTo(null);
      if (r.removed) setErr(r.removed);
      await com.reload();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if ((post.loading && !post.data) || (com.loading && !com.data)) return <Screen back title="Post"><Loading /></Screen>;
  if (com.error) return <Screen back title="Post"><ErrorBox message={com.error} onRetry={com.reload} /></Screen>;

  const composer = com.data?.can_post ? (
    <View style={{ gap: 6 }}>
      {to ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ flex: 1, fontSize: F.small, color: C.sub }}>Replying to {to.user}</Text>
          <Pressable onPress={() => setTo(null)} accessibilityRole="button" accessibilityLabel="Cancel reply" hitSlop={8}>
            <Icon name="x" size={18} color={C.sub} />
          </Pressable>
        </View>
      ) : null}
      {err ? <Text style={{ color: C.red, fontSize: F.small }}>{err}</Text> : null}
      <View style={{ flexDirection: 'row', gap: S.sm, alignItems: 'flex-end' }}>
        <TextInput value={text} onChangeText={setText} placeholder={to ? 'Write a reply' : 'Write a comment'} placeholderTextColor={C.faint} multiline style={{ flex: 1, minHeight: 48, maxHeight: 120, borderWidth: 1.5, borderColor: C.field, paddingHorizontal: 12, paddingVertical: 12, fontSize: F.body, color: C.text, backgroundColor: C.white }} accessibilityLabel="Comment" />
        <Btn icon="send" label="" busy={busy} onPress={send} style={{ width: 52 }} />
      </View>
    </View>
  ) : undefined;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen back title="Post" footer={composer} refreshing={com.refreshing} onRefresh={com.pull}>
        {post.data ? <PostCard p={post.data} slug={slug} full onDeleted={() => router.back()} /> : null}
        <Pressable onPress={() => setShown(!shown)} accessibilityRole="button" accessibilityState={{ expanded: shown }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: S.sm, minHeight: 44, backgroundColor: pressed ? C.hover : 'transparent' })}>
          <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>Comments{com.data?.items.length ? ` (${com.data.items.reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0)})` : ''}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{shown ? 'Hide' : 'Show'}</Text>
            <Icon name={shown ? 'chevron-up' : 'chevron-down'} size={18} color={C.sub} />
          </View>
        </Pressable>
        {!shown ? null : !com.data?.items.length ? <Empty icon="message-circle" title="No comments yet" body={com.data?.can_post ? 'Start the conversation.' : undefined} /> : null}
        {!shown ? null : com.data?.items.map((c) => (
          <CommentWithReplies key={c.id} c={c} onReply={com.data?.can_post ? setTo : undefined} onDeleted={com.reload} />
        ))}
      </Screen>
    </KeyboardAvoidingView>
  );
}
