import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { api, errorText } from '../lib/api';
import { C, F, S } from '../lib/theme';
import type { Comment, Post } from '../lib/types';
import { Icon, Tag } from './ui';

/** Avatar is always a picture of the member's car (or their first letter). Names are usernames only. */
export function Avatar({ uri, name, size = 40 }: { uri?: string; name: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} /> : <Text style={{ color: C.white, fontWeight: '900', fontSize: size * 0.42 }}>{(name || '?').slice(0, 1).toUpperCase()}</Text>}
    </View>
  );
}

export function LikeBtn({ kind, id, likes, liked, onChange }: { kind: 'post' | 'comment' | 'bcomment'; id: number; likes: number; liked: boolean; onChange?: (liked: boolean, likes: number) => void }) {
  const [st, setSt] = useState({ liked, likes });
  const tap = async () => {
    const next = { liked: !st.liked, likes: st.likes + (st.liked ? -1 : 1) };
    setSt(next);
    try {
      const r = await api.post<{ liked: boolean; likes: number }>('groups/like', { kind, id });
      setSt({ liked: r.liked, likes: r.likes });
      onChange?.(r.liked, r.likes);
    } catch (e) {
      setSt(st);
      Alert.alert('Sorry', errorText(e));
    }
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={st.liked ? 'Unlike' : 'Like'} accessibilityState={{ selected: st.liked }} onPress={tap} hitSlop={8} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 8, backgroundColor: pressed ? C.hover : 'transparent' })}>
      <Icon name="heart" size={18} color={st.liked ? C.red : C.sub} />
      <Text style={{ fontSize: F.small, fontWeight: '800', color: st.liked ? C.red : C.sub }}>{st.likes || 'Like'}</Text>
    </Pressable>
  );
}

export function PostCard({ p, slug, onDeleted, full }: { p: Post; slug: string; onDeleted?: () => void; full?: boolean }) {
  const open = () => router.push({ pathname: '/post/[id]', params: { id: String(p.id), slug } });
  const more = () =>
    Alert.alert('Post', undefined, [
      ...(p.can_del
        ? [
            {
              text: 'Delete post',
              style: 'destructive' as const,
              onPress: async () => {
                try {
                  await api.del(`groups/post/${p.id}`);
                  onDeleted?.();
                } catch (e) {
                  Alert.alert('Sorry', errorText(e));
                }
              },
            },
          ]
        : []),
      ...(!p.mine ? [{ text: 'Report post', onPress: () => report('topic', p.id) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  return (
    <View style={{ backgroundColor: C.white, borderWidth: 1.5, borderColor: p.pinned ? C.black : C.line }}>
      <Pressable disabled={full} onPress={open} accessibilityRole="button" accessibilityLabel={`Post by ${p.user}: ${p.title || p.body.slice(0, 60)}`} style={({ pressed }) => ({ padding: S.md, gap: S.sm, backgroundColor: pressed ? C.hover : 'transparent' })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
          <Avatar uri={p.avatar} name={p.user} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '900', color: C.text }}>{p.user}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>
              {p.when}
              {p.catname ? ` · ${p.catname}` : ''}
            </Text>
          </View>
          {p.pinned ? <Tag label="PINNED" kind="black" /> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Post options" onPress={more} hitSlop={10} style={{ padding: 4 }}>
            <Icon name="more-horizontal" color={C.sub} />
          </Pressable>
        </View>
        {p.title ? <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{p.title}</Text> : null}
        {p.body ? (
          <Text style={{ fontSize: F.body, color: C.text, lineHeight: 22 }} numberOfLines={full ? undefined : 6}>
            {p.body}
          </Text>
        ) : null}
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: S.sm }}>
        <LikeBtn kind="post" id={p.id} likes={p.likes} liked={p.liked} />
        <Pressable disabled={full} onPress={open} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, backgroundColor: pressed ? C.hover : 'transparent' })}>
          <Icon name="message-circle" size={18} color={C.sub} />
          <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{p.comments ? `${p.comments} comment${p.comments === 1 ? '' : 's'}` : 'Comment'}</Text>
        </Pressable>
        {p.locked ? <Text style={{ marginLeft: 'auto', fontSize: F.small, color: C.sub }}>Comments closed</Text> : null}
      </View>
      {!full && p.preview?.length ? (
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, padding: S.md, gap: S.sm, backgroundColor: C.page }}>
          {p.preview.slice(0, 2).map((c) => (
            <Text key={c.id} style={{ fontSize: F.small, color: C.text }} numberOfLines={2}>
              <Text style={{ fontWeight: '900' }}>{c.user} </Text>
              {c.removed ? 'Comment removed' : c.body}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function CommentRow({ c, onReply, onDeleted, reply }: { c: Comment; onReply?: (c: Comment) => void; onDeleted?: () => void; reply?: boolean }) {
  const more = () =>
    Alert.alert('Comment', undefined, [
      ...(c.can_del
        ? [
            {
              text: 'Delete comment',
              style: 'destructive' as const,
              onPress: async () => {
                try {
                  await api.del(`groups/comment/${c.id}`);
                  onDeleted?.();
                } catch (e) {
                  Alert.alert('Sorry', errorText(e));
                }
              },
            },
          ]
        : []),
      ...(!c.mine ? [{ text: 'Report comment', onPress: () => report('post', c.id) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  return (
    <View style={{ flexDirection: 'row', gap: S.sm, marginLeft: reply ? 48 : 0 }}>
      <Avatar uri={c.avatar} name={c.user} size={reply ? 28 : 36} />
      <View style={{ flex: 1 }}>
        <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line, padding: S.sm, gap: 2 }}>
          <Text style={{ fontWeight: '900', color: C.text, fontSize: F.small }}>{c.user}</Text>
          <Text style={{ color: c.removed ? C.sub : C.text, fontSize: F.body, fontStyle: c.removed ? 'italic' : 'normal' }}>{c.removed ? 'This comment was removed.' : c.body}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ fontSize: 12, color: C.sub, marginRight: 4 }}>{c.when}</Text>
          {!c.removed ? <LikeBtn kind="comment" id={c.id} likes={c.likes} liked={c.liked} /> : null}
          {onReply && !c.removed ? (
            <Pressable onPress={() => onReply(c)} hitSlop={6} style={{ padding: 6 }} accessibilityRole="button">
              <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>Reply</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={more} hitSlop={6} style={{ padding: 6 }} accessibilityRole="button" accessibilityLabel="Comment options">
            <Icon name="more-horizontal" size={16} color={C.sub} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function report(kind: string, id: number) {
  Alert.alert('Report this?', 'Tell the group admins and Reggie about something that breaks the rules, harasses someone or shares a rego or personal details.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Report',
      style: 'destructive',
      onPress: async () => {
        try {
          const r = await api.post<{ message: string }>('groups/report', { kind, id, reason: 'Reported from the app' });
          Alert.alert('Thanks', r.message);
        } catch (e) {
          Alert.alert('Sorry', errorText(e));
        }
      },
    },
  ]);
}
