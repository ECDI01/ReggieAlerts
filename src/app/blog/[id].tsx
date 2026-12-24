import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, Share, Text, TextInput, View } from 'react-native';
import { AdMobBanner } from '../../components/AdMobBanner';
import { BlogHtml } from '../../components/BlogHtml';
import { Avatar, LikeBtn } from '../../components/PostCard';
import { Btn, ErrorBox, Icon, Loading, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { openWeb } from '../../lib/checkout';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

type Post = {
  id: number;
  title: string;
  url: string;
  cover: string;
  cat: string;
  date: string;
  mins: number;
  likes: number;
  liked: boolean;
  comments: number;
  author: string;
  content: string;
  open: boolean;
  group: { id: number; name: string; slug: string; logo: string };
  picks: { name: string; url: string; note: string }[];
  admob?: boolean;
};
type BComment = { id: number; parent: number; user: string; avatar: string; body: string; when: string; likes: number; liked: boolean; can_del: boolean; replies?: BComment[] };

export default function BlogPost() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const post = useLoad<Post>(() => api.get(`groups/blog/${id}`), [id, user?.username]);
  const com = useLoad<{ items: BComment[]; open: boolean }>(() => api.get(`groups/blog/${id}/comments`), [id, user?.username]);
  const [text, setText] = useState('');
  const [to, setTo] = useState<BComment | null>(null);
  const [busy, setBusy] = useState(false);
  const [showComments, setShowComments] = useState(true);

  useEffect(() => {
    api.post(`groups/blog/${id}/view`).catch(() => {});
  }, [id]);

  if (post.loading && !post.data) return <Screen back title="Blog"><Loading /></Screen>;
  if (post.error || !post.data) return <Screen back title="Blog"><ErrorBox message={post.error || 'Post not found.'} onRetry={post.reload} /></Screen>;
  const p = post.data;

  const send = async () => {
    if (!user) return router.push({ pathname: '/sign-in', params: { next: `/blog/${id}` } });
    if (!text.trim()) return;
    setBusy(true);
    try {
      await api.post(`groups/blog/${id}/comments`, { body: text, parent: to ? to.id : 0 });
      setText('');
      setTo(null);
      com.reload();
    } catch (e) {
      Alert.alert('Not posted', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const del = (c: BComment) =>
    Alert.alert('Delete this comment?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`groups/blog-comment/${c.id}`);
            com.reload();
          } catch (e) {
            Alert.alert('Sorry', errorText(e));
          }
        },
      },
    ]);
  const clickPick = (url: string) => {
    api.post(`groups/blog/${id}/click`).catch(() => {});
    openWeb(url);
  };
  const total = (com.data?.items ?? []).reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0);

  return (
    <Screen back title={p.group.name || 'Blog'} pad={false} right={<Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={() => Share.share({ message: `${p.title} ${p.url}` })} hitSlop={10}><Icon name="share-2" color={C.white} /></Pressable>}>
      {p.cover ? <Image source={{ uri: p.cover }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} /> : null}
      <View style={{ padding: S.lg, gap: S.lg }}>
        <View style={{ gap: 6 }}>
          {p.cat ? <Text style={{ fontSize: 12, fontWeight: '900', color: C.red, letterSpacing: 1 }}>{p.cat.toUpperCase()}</Text> : null}
          <Text style={{ fontSize: 28, lineHeight: 32, fontWeight: '900', color: C.text }}>{p.title}</Text>
          <Text style={{ fontSize: F.small, color: C.sub }}>
            {p.author} · {p.date} · {p.mins} min read
          </Text>
        </View>
        <BlogHtml html={p.content} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 4 }}>
          <LikeBtn kind="blog" id={p.id} likes={p.likes} liked={p.liked} />
          <Text style={{ fontSize: F.small, color: C.sub }}>
            {total} comment{total === 1 ? '' : 's'}
          </Text>
        </View>

        {p.picks?.length ? (
          <View style={{ backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md, gap: S.sm }}>
            <Text style={{ fontSize: 11, fontWeight: '900', letterSpacing: 1, color: C.sub }}>SPONSORED · RECOMMENDED BY {p.group.name.toUpperCase()}</Text>
            {p.picks.map((k, i) => (
              <Pressable key={i} accessibilityRole="link" onPress={() => clickPick(k.url)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingVertical: 6, backgroundColor: pressed ? C.hover : 'transparent' })}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: C.text }}>{k.name}</Text>
                  {k.note ? <Text style={{ fontSize: F.small, color: C.sub }}>{k.note}</Text> : null}
                </View>
                <Icon name="external-link" size={16} color={C.sub} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {p.admob ? <AdMobBanner /> : null}

        {p.group.slug ? <Btn kind="line" icon="users" label={`More from ${p.group.name}`} onPress={() => router.push({ pathname: '/group/[slug]', params: { slug: p.group.slug } })} /> : null}

        <Pressable onPress={() => setShowComments(!showComments)} accessibilityRole="button" accessibilityState={{ expanded: showComments }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, backgroundColor: pressed ? C.hover : 'transparent' })}>
          <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>Comments{total ? ` (${total})` : ''}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{showComments ? 'Hide' : 'Show'}</Text>
            <Icon name={showComments ? 'chevron-up' : 'chevron-down'} size={18} color={C.sub} />
          </View>
        </Pressable>
        {showComments ? (
          <>
            {(com.data?.items ?? []).map((c) => (
              <BlogComment key={c.id} c={c} onReply={com.data?.open ? setTo : undefined} onDelete={del} />
            ))}
            {com.data?.open ? (
              <View style={{ gap: 6 }}>
                {to ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ flex: 1, fontSize: F.small, color: C.sub }}>Replying to {to.user}</Text>
                    <Pressable onPress={() => setTo(null)} accessibilityRole="button" accessibilityLabel="Cancel reply" hitSlop={8}>
                      <Icon name="x" size={18} color={C.sub} />
                    </Pressable>
                  </View>
                ) : null}
                <TextInput value={text} onChangeText={setText} multiline maxLength={2000} placeholder={user ? 'Write a comment' : 'Sign in to comment'} placeholderTextColor={C.faint} accessibilityLabel="Comment" style={{ minHeight: 80, borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, padding: 12, fontSize: F.body, color: C.text, textAlignVertical: 'top' }} />
                <Btn icon="send" label={user ? 'Post comment' : 'Sign in to comment'} busy={busy} onPress={send} />
              </View>
            ) : (
              <Text style={{ fontSize: F.small, color: C.sub }}>Comments are closed on this post.</Text>
            )}
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function BlogComment({ c, onReply, onDelete }: { c: BComment; onReply?: (c: BComment) => void; onDelete: (c: BComment) => void }) {
  const [open, setOpen] = useState(false);
  const n = c.replies?.length ?? 0;
  const row = (x: BComment, reply?: boolean) => (
    <View key={x.id} style={{ flexDirection: 'row', gap: S.sm, marginLeft: reply ? 44 : 0 }}>
      <Avatar uri={x.avatar} name={x.user} size={reply ? 28 : 36} />
      <View style={{ flex: 1 }}>
        <View style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.line, padding: S.sm, gap: 2 }}>
          <Text style={{ fontWeight: '900', color: C.text, fontSize: F.small }}>{x.user}</Text>
          <Text style={{ color: C.text, fontSize: F.body }}>{x.body}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ fontSize: 12, color: C.sub, marginRight: 4 }}>{x.when}</Text>
          <LikeBtn kind="bcomment" id={x.id} likes={x.likes} liked={x.liked} />
          {onReply ? (
            <Pressable onPress={() => onReply(c)} hitSlop={6} style={{ padding: 6 }} accessibilityRole="button">
              <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>Reply</Text>
            </Pressable>
          ) : null}
          {x.can_del ? (
            <Pressable onPress={() => onDelete(x)} hitSlop={6} style={{ padding: 6 }} accessibilityRole="button" accessibilityLabel="Delete comment">
              <Icon name="trash-2" size={15} color={C.sub} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
  return (
    <View style={{ gap: S.sm }}>
      {row(c)}
      {n ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} hitSlop={6} style={{ marginLeft: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, alignSelf: 'flex-start' }}>
          <Icon name={open ? 'chevron-up' : 'corner-down-right'} size={16} color={C.sub} />
          <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{open ? `Hide ${n === 1 ? 'reply' : 'replies'}` : `View ${n} ${n === 1 ? 'reply' : 'replies'}`}</Text>
        </Pressable>
      ) : null}
      {open ? c.replies!.map((r) => row(r, true)) : null}
    </View>
  );
}
