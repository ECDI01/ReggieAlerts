import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from 'react-native';
import { api, errorText } from '../lib/api';
import { C, F, S } from '../lib/theme';
import type { Comment, Post, Reaction } from '../lib/types';
import { Icon, Tag } from './ui';

/** Avatar is always a picture of the member's car (or their first letter). Names are usernames only. */
export function Avatar({ uri, name, size = 40 }: { uri?: string; name: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} /> : <Text style={{ color: C.white, fontWeight: '900', fontSize: size * 0.42 }}>{(name || '?').slice(0, 1).toUpperCase()}</Text>}
    </View>
  );
}

export function LikeBtn({ kind, id, likes, liked, onChange }: { kind: 'post' | 'comment' | 'bcomment' | 'blog'; id: number; likes: number; liked: boolean; onChange?: (liked: boolean, likes: number) => void }) {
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

export const REACTIONS: { key: Reaction; emoji: string; label: string }[] = [
  { key: 'love', emoji: '♥️', label: 'Love' },
  { key: 'like', emoji: '👍', label: 'Like' },
  { key: 'hope', emoji: '🤞', label: 'Hope' },
  { key: 'celebrate', emoji: '🎉', label: 'Celebrate' },
];

type RxState = { react: Reaction | ''; reacts: Partial<Record<Reaction, number>>; likes: number };

function rxFrom(p: Post): RxState {
  const reacts = p.reacts && Object.keys(p.reacts).length ? p.reacts : p.likes ? { like: p.likes } : {};
  return { react: p.react || (p.liked ? 'like' : ''), reacts, likes: p.likes };
}

/** The little row of reaction emojis and the total, e.g. ♥️👍 12. */
export function ReactSummary({ st }: { st: RxState }) {
  const list = REACTIONS.filter((r) => (st.reacts[r.key] ?? 0) > 0).sort((a, b) => (st.reacts[b.key] ?? 0) - (st.reacts[a.key] ?? 0));
  const total = list.reduce((n, r) => n + (st.reacts[r.key] ?? 0), 0);
  if (!total) return null;
  return (
    <View accessible accessibilityLabel={list.map((r) => `${st.reacts[r.key]} ${r.label.toLowerCase()}`).join(', ')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ flexDirection: 'row' }}>
        {list.slice(0, 3).map((r) => (
          <View key={r.key} style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line, marginRight: -4 }}>
            <Text style={{ fontSize: 13 }}>{r.emoji}</Text>
          </View>
        ))}
      </View>
      <Text style={{ fontSize: F.small, color: C.sub, fontWeight: '700', marginLeft: 6 }}>{total}</Text>
    </View>
  );
}

/** React button: tap to open the picker, choose love, like, hope or celebrate. Tap your own one again to take it back. */
function ReactBtn({ id, st, onChange }: { id: number; st: RxState; onChange: (s: RxState) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const mine = REACTIONS.find((r) => r.key === st.react);
  const pick = async (k: Reaction) => {
    setOpen(false);
    setBusy(true);
    try {
      const r = await api.post<{ react: Reaction | ''; reacts: Partial<Record<Reaction, number>>; likes: number }>('groups/like', { kind: 'post', id, react: k });
      onChange({ react: r.react, reacts: r.reacts || {}, likes: r.likes });
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ position: 'relative' }}>
      {open ? (
        <View accessibilityRole="menu" style={{ position: 'absolute', bottom: 46, left: 0, zIndex: 20, flexDirection: 'row', gap: 2, backgroundColor: C.white, borderWidth: 2, borderColor: C.black, padding: 4, elevation: 6, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}>
          {REACTIONS.map((r) => (
            <Pressable key={r.key} accessibilityRole="menuitem" accessibilityLabel={r.label} accessibilityState={{ selected: st.react === r.key }} onPress={() => pick(r.key)} style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: st.react === r.key ? C.red : pressed ? C.hover : C.white })}>
              <Text style={{ fontSize: 26 }}>{r.emoji}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={mine ? `Your reaction: ${mine.label}. Change it` : 'React to this post'} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 8, minHeight: 44, backgroundColor: pressed ? C.hover : 'transparent' })}>
        {busy ? <ActivityIndicator size="small" color={C.red} /> : mine ? <Text style={{ fontSize: 18 }}>{mine.emoji}</Text> : <Icon name="heart" size={18} color={C.sub} />}
        <Text style={{ fontSize: F.small, fontWeight: '800', color: mine ? C.red : C.sub }}>{mine ? mine.label : 'React'}</Text>
      </Pressable>
    </View>
  );
}

/** A post's whole comment thread, folded in or out under the post. */
function Thread({ postId, onReply }: { postId: number; onReply?: (c: Comment) => void }) {
  const [items, setItems] = useState<Comment[] | null>(null);
  const [err, setErr] = useState('');
  const load = React.useCallback(async () => {
    try {
      const r = await api.get<{ items: Comment[] }>(`groups/topic/${postId}/comments`);
      setItems(r.items);
    } catch (e) {
      setErr(errorText(e));
    }
  }, [postId]);
  React.useEffect(() => {
    load();
  }, [load]);
  if (err) return <Text style={{ color: C.red, fontSize: F.small }}>{err}</Text>;
  if (!items) return <ActivityIndicator color={C.red} />;
  return (
    <View style={{ gap: S.sm }}>
      {items.map((c) => (
        <CommentWithReplies key={c.id} c={c} onReply={onReply} onDeleted={load} />
      ))}
    </View>
  );
}

/** A comment with its replies folded away until you tap "View 2 replies". */
export function CommentWithReplies({ c, onReply, onDeleted }: { c: Comment; onReply?: (c: Comment) => void; onDeleted?: () => void }) {
  const [open, setOpen] = useState(false);
  const n = c.replies?.length ?? 0;
  return (
    <View style={{ gap: S.sm }}>
      <CommentRow c={c} onReply={onReply} onDeleted={onDeleted} />
      {n ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} hitSlop={6} style={{ marginLeft: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, alignSelf: 'flex-start' }}>
          <Icon name={open ? 'chevron-up' : 'corner-down-right'} size={16} color={C.sub} />
          <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{open ? `Hide ${n === 1 ? 'reply' : 'replies'}` : `View ${n} ${n === 1 ? 'reply' : 'replies'}`}</Text>
        </Pressable>
      ) : null}
      {open ? c.replies!.map((r) => <CommentRow key={r.id} c={r} reply onReply={onReply ? () => onReply(c) : undefined} onDeleted={onDeleted} />) : null}
    </View>
  );
}

export function PostCard({ p, slug, onDeleted, full }: { p: Post; slug: string; onDeleted?: () => void; full?: boolean }) {
  const open = () => router.push({ pathname: '/post/[id]', params: { id: String(p.id), slug } });
  const [rx, setRx] = useState<RxState>(() => rxFrom(p));
  const [thread, setThread] = useState(false);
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
      {Object.keys(rx.reacts).length ? (
        <View style={{ paddingHorizontal: S.md, paddingBottom: S.sm }}>
          <ReactSummary st={rx} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: S.sm, zIndex: 5 }}>
        <ReactBtn id={p.id} st={rx} onChange={setRx} />
        <Pressable
          onPress={full ? undefined : p.comments ? () => setThread(!thread) : open}
          disabled={full}
          accessibilityRole="button"
          accessibilityState={p.comments && !full ? { expanded: thread } : undefined}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, minHeight: 44, backgroundColor: pressed ? C.hover : 'transparent' })}>
          <Icon name="message-circle" size={18} color={C.sub} />
          <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{p.comments ? (thread ? 'Hide comments' : `${p.comments} comment${p.comments === 1 ? '' : 's'}`) : 'Comment'}</Text>
          {p.comments && !full ? <Icon name={thread ? 'chevron-up' : 'chevron-down'} size={16} color={C.sub} /> : null}
        </Pressable>
        {p.locked ? <Text style={{ marginLeft: 'auto', fontSize: F.small, color: C.sub }}>Comments closed</Text> : null}
      </View>
      {!full && thread ? (
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, padding: S.md, gap: S.sm, backgroundColor: C.page }}>
          <Thread postId={p.id} />
          <View style={{ flexDirection: 'row', gap: S.md }}>
            <Pressable onPress={open} accessibilityRole="button" hitSlop={6} style={{ paddingVertical: 6 }}>
              <Text style={{ fontSize: F.small, fontWeight: '800', color: C.red }}>{p.locked ? 'Open post' : 'Write a comment'}</Text>
            </Pressable>
            <Pressable onPress={() => setThread(false)} accessibilityRole="button" hitSlop={6} style={{ paddingVertical: 6 }}>
              <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>Hide comments</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {!full && !thread && p.preview?.length ? (
        <Pressable onPress={() => setThread(true)} accessibilityRole="button" accessibilityLabel="Show comments" style={({ pressed }) => ({ borderTopWidth: 1, borderTopColor: C.line, padding: S.md, gap: S.sm, backgroundColor: pressed ? C.hover : C.page })}>
          {p.preview.slice(0, 2).map((c) => (
            <Text key={c.id} style={{ fontSize: F.small, color: C.text }} numberOfLines={2}>
              <Text style={{ fontWeight: '900' }}>{c.user} </Text>
              {c.removed ? 'Comment removed' : c.body}
            </Text>
          ))}
        </Pressable>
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
