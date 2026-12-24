import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EventRow } from '../../components/EventRow';
import { Avatar, PostCard, report } from '../../components/PostCard';
import { AdMobBanner } from '../../components/AdMobBanner';
import { Sponsor, SponsorAd } from '../../components/SponsorAd';
import { Btn, Card, Empty, ErrorBox, Icon, Loading, Note, P, Screen, Section, Tag } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { openCheckout, openWeb } from '../../lib/checkout';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import type { EventCard, GroupCard, Post } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

type Group = GroupCard & {
  about: string;
  rules: string[];
  perks: string;
  period: string;
  me: { signed_in: boolean; member: boolean; lapsed: boolean; role: string; admin: boolean; invited: boolean; paid_until: string };
  can_see: boolean;
  can_read: boolean;
  can_post: boolean;
  cats: { key: string; label: string; n: number }[];
  events: EventCard[];
  admins: string[];
  me_avatar: string;
  blogs: number;
  raffles: number;
  raffle_open: number;
};
type Feed = { items: Post[]; page: number; pages: number; ads?: { feed_all?: Sponsor[]; admob?: boolean } };
type Blog = { id: number; title: string; url: string; excerpt: string; cover: string; cat: string; date: string; mins: number; likes: number; comments: number; author: string };
type Raffle = { id: number; title: string; price: string; left: number; max: number; draw_short: string; status: string; selling: boolean; prizes: any[] };

const TABS = ['Posts', 'Events', 'Blog', 'Raffles', 'About'] as const;
type Tab = (typeof TABS)[number];

export default function GroupPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { user } = useSession();
  const { data: g, error, loading, refreshing, reload, pull } = useLoad<Group>(() => api.get(`groups/g/${slug}`), [slug, user?.username]);
  const [tab, setTab] = useState<Tab>('Posts');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [bump, setBump] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setBump((n) => n + 1);
    }, []),
  );

  if (loading && !g) return <Screen back title="Group"><Loading /></Screen>;
  if (error || !g) return <Screen back title="Group"><ErrorBox message={error || 'Group not found.'} onRetry={reload} /></Screen>;

  const join = async () => {
    if (!user) return router.push({ pathname: '/sign-in', params: { next: `/group/${slug}` } });
    setBusy(true);
    try {
      const r = await api.post<{ message?: string; checkout_url?: string }>(`groups/g/${slug}/join`, code ? { code } : {});
      if (r.checkout_url) await openCheckout(r.checkout_url);
      else if (r.message) Alert.alert('Groups', r.message);
      await reload();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const leave = () =>
    Alert.alert(`Leave ${g.name}?`, g.membership === 'paid' ? 'Your paid membership stops renewing.' : undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            const r = await api.post<{ message: string }>(`groups/g/${slug}/leave`);
            Alert.alert('Groups', r.message);
            await reload();
          } catch (e) {
            Alert.alert('Sorry', errorText(e));
          }
        },
      },
    ]);

  const tabs = TABS.filter((t) => (t === 'Blog' ? g.blogs > 0 : t === 'Raffles' ? g.raffles > 0 : true));
  const member = g.me.member || g.me.admin;
  const needsCode = g.access !== 'open' && !g.me.invited;

  return (
    <Screen back title="Group" refreshing={refreshing} onRefresh={pull} pad={false}>
      <View style={{ backgroundColor: C.black, padding: S.lg, gap: S.md }}>
        <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
          <View style={{ width: 72, height: 72, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {g.logo ? <Image source={{ uri: g.logo }} style={{ width: 72, height: 72 }} /> : <Text style={{ color: C.white, fontSize: 30, fontWeight: '900' }}>{g.name.slice(0, 1)}</Text>}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: C.white, fontSize: F.title, fontWeight: '900' }}>{g.name}</Text>
            <Text style={{ color: '#BBBBBB', fontSize: F.small }}>
              {g.type}
              {g.town ? ` · ${g.town} ${g.state}` : ''} · {g.members} member{g.members === 1 ? '' : 's'}
            </Text>
          </View>
        </View>
        {member ? (
          <View style={{ flexDirection: 'row', gap: S.sm, flexWrap: 'wrap', alignItems: 'center' }}>
            <Tag label={g.me.admin ? 'YOU RUN THIS GROUP' : "YOU'RE A MEMBER"} kind="red" />
            {g.me.admin || (g.me.role && g.me.role !== 'member') ? <Btn small kind="line" icon="settings" label="Manage" onPress={() => router.push({ pathname: '/gm/[gid]', params: { gid: String(g.id) } })} style={{ backgroundColor: C.white }} /> : null}
            {g.me.paid_until ? <Text style={{ color: '#BBBBBB', fontSize: F.small }}>Paid until {g.me.paid_until}</Text> : null}
            {!g.me.admin ? (
              <Pressable onPress={leave} accessibilityRole="button" style={{ marginLeft: 'auto', padding: 6 }}>
                <Text style={{ color: '#BBBBBB', fontWeight: '800', fontSize: F.small }}>Leave group</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={{ gap: S.sm }}>
            {g.me.lapsed ? <Text style={{ color: C.white }}>Your membership has run out. Renew to keep posting.</Text> : null}
            {needsCode && user ? <TextInput value={code} onChangeText={setCode} placeholder="Invite code" placeholderTextColor="#888" autoCapitalize="characters" style={{ backgroundColor: C.white, minHeight: 48, paddingHorizontal: 12, fontSize: F.body }} accessibilityLabel="Invite code" /> : null}
            <Btn kind="red" icon="user-plus" busy={busy} label={g.membership === 'paid' ? `Join · ${g.price}` : g.me.lapsed ? 'Renew membership' : 'Join group'} onPress={join} />
            {g.membership === 'paid' ? <Text style={{ color: '#BBBBBB', fontSize: F.small }}>You pay the group on a secure Stripe page.</Text> : null}
          </View>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line, flexGrow: 0 }}>
        {tabs.map((t) => (
          <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={({ pressed }) => ({ paddingHorizontal: S.lg, minHeight: 48, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: tab === t ? C.red : 'transparent', backgroundColor: pressed ? C.hover : C.white })}>
            <Text style={{ fontWeight: '900', color: tab === t ? C.red : C.text }}>
              {t}
              {t === 'Raffles' && g.raffle_open ? ` (${g.raffle_open})` : ''}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={{ padding: S.lg, gap: S.md }}>
        {tab === 'Posts' ? <PostsTab g={g} bump={bump} /> : null}
        {tab === 'Events' ? <EventsTab g={g} /> : null}
        {tab === 'Blog' ? <BlogTab slug={g.slug} /> : null}
        {tab === 'Raffles' ? <RafflesTab slug={g.slug} /> : null}
        {tab === 'About' ? (
          <>
            {g.about ? (
              <Section title="About">
                <P>{g.about}</P>
              </Section>
            ) : null}
            {g.perks ? (
              <Section title="Member perks">
                <P>{g.perks}</P>
              </Section>
            ) : null}
            {g.rules?.length ? (
              <Section title="Group rules">
                {g.rules.map((r, i) => (
                  <Text key={i} style={{ fontSize: F.body, color: C.text }}>
                    {i + 1}. {r}
                  </Text>
                ))}
              </Section>
            ) : null}
            {g.admins?.length ? (
              <Section title="Run by">
                <P>{g.admins.join(', ')}</P>
              </Section>
            ) : null}
            <Btn kind="ghost" icon="flag" label="Report this group" onPress={() => report('group', g.id)} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function PostsTab({ g, bump }: { g: Group; bump: number }) {
  const [items, setItems] = useState<Post[]>([]);
  const [ads, setAds] = useState<Sponsor[]>([]);
  const [admob, setAdmob] = useState(false);
  const [page, setPage] = useState({ page: 1, pages: 1 });
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState('');
  const [cat, setCat] = useState('');
  const load = async (p = 1) => {
    if (!g.can_read) return setBusy(false);
    try {
      const r = await api.get<Feed>(`groups/g/${g.slug}/feed`, { page: p, cat });
      setItems(p === 1 ? r.items : [...items, ...r.items]);
      setPage({ page: r.page, pages: r.pages });
      if (p === 1) {
        setAds((r.ads?.feed_all ?? []).filter((a) => a && a.who === 'sponsor'));
        setAdmob(!!r.ads?.admob);
      }
      setErr('');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  React.useEffect(() => {
    setBusy(true);
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.slug, g.me.member, cat, bump]);

  if (!g.can_read) return <Empty icon="lock" title="Members only" body="Join the group to see and write posts." />;
  // Paid group ads go between posts: after the 2nd post, then after every 4th, taking turns.
  const slot = (i: number) => i === 1 || (i > 1 && (i - 1) % 4 === 0) || (i === items.length - 1 && items.length < 2);
  const adAfter = (i: number) => (ads.length && slot(i) ? ads[Math.max(0, Math.floor((i - 1) / 4)) % ads.length] : null);
  // Free groups with no sponsor: a Google ad in the same places (Reggie's AdMob).
  const googleAfter = (i: number) => !ads.length && admob && slot(i);
  return (
    <>
      {g.can_post ? (
        <Pressable onPress={() => router.push({ pathname: '/group/new-post', params: { slug: g.slug } })} accessibilityRole="button" accessibilityLabel="Write a post" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: pressed ? C.hover : C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md })}>
          <Avatar uri={g.me_avatar} name="Me" size={36} />
          <Text style={{ flex: 1, color: C.faint, fontSize: F.body }}>Share something with the group…</Text>
          <Icon name="edit-3" color={C.red} />
        </Pressable>
      ) : null}
      {g.cats?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[{ key: '', label: 'All posts', n: 0 }, ...g.cats.filter((c) => c.key)].map((c) => (
            <Pressable key={c.key} onPress={() => setCat(c.key)} accessibilityRole="button" accessibilityState={{ selected: cat === c.key }} style={({ pressed }) => ({ borderWidth: 1.5, borderColor: cat === c.key ? C.red : C.field, backgroundColor: cat === c.key ? C.red : pressed ? C.hover : C.white, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' })}>
              <Text style={{ fontSize: F.small, fontWeight: '800', color: cat === c.key ? C.white : C.text }}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {err ? <ErrorBox message={err} onRetry={() => load(1)} /> : null}
      {busy ? <ActivityIndicator color={C.red} /> : null}
      {!busy && !items.length ? <Empty icon="message-square" title="No posts yet" body={g.can_post ? 'Be the first to say g\'day.' : undefined} /> : null}
      {items.map((p, i) => (
        <React.Fragment key={p.id}>
          <PostCard p={p} slug={g.slug} onDeleted={() => load(1)} />
          {adAfter(i) ? <SponsorAd ad={adAfter(i) as Sponsor} /> : googleAfter(i) ? <AdMobBanner /> : null}
        </React.Fragment>
      ))}
      {page.page < page.pages ? <Btn kind="line" label="Show older posts" onPress={() => load(page.page + 1)} /> : null}
    </>
  );
}

function EventsTab({ g }: { g: Group }) {
  const list = g.events ?? [];
  return list.length ? <>{list.map((e) => <EventRow key={e.id} e={e} />)}</> : <Empty icon="calendar" title="No events coming up" body="When the group posts an event, it shows here." />;
}

function BlogTab({ slug }: { slug: string }) {
  const { data, error, loading, reload } = useLoad<{ items: Blog[] }>(() => api.get('groups/blog', { group: slug, per: 20 }), [slug]);
  if (loading && !data) return <ActivityIndicator color={C.red} />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data?.items.length) return <Empty icon="book-open" title="No blog posts yet" />;
  return (
    <>
      {data.items.map((b) => (
        <Pressable key={b.id} onPress={() => router.push({ pathname: '/blog/[id]', params: { id: String(b.id) } })} accessibilityRole="button" style={({ pressed }) => ({ backgroundColor: pressed ? C.hover : C.white, borderWidth: 1.5, borderColor: C.line })}>
          {b.cover ? <Image source={{ uri: b.cover }} style={{ width: '100%', aspectRatio: 2, backgroundColor: C.hover }} /> : null}
          <View style={{ padding: S.md, gap: 4 }}>
            {b.cat ? <Text style={{ fontSize: 11, fontWeight: '900', color: C.red, letterSpacing: 1 }}>{b.cat.toUpperCase()}</Text> : null}
            <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{b.title}</Text>
            <Text style={{ fontSize: F.small, color: C.sub }} numberOfLines={3}>
              {b.excerpt}
            </Text>
            <Text style={{ fontSize: 12, color: C.sub }}>
              {b.author} · {b.date} · {b.mins} min read · {b.likes} likes · {b.comments} comments
            </Text>
          </View>
        </Pressable>
      ))}
    </>
  );
}

function RafflesTab({ slug }: { slug: string }) {
  const { data, error, loading, reload } = useLoad<{ items: Raffle[] }>(() => api.get(`groups/g/${slug}/raffles`), [slug]);
  if (loading && !data) return <ActivityIndicator color={C.red} />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data?.items.length) return <Empty icon="gift" title="No raffles right now" />;
  return (
    <>
      {data.items.map((r) => (
        <Card key={r.id} onPress={() => router.push({ pathname: '/raffle/[id]', params: { id: String(r.id) } })} accessibilityLabel={r.title}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={{ width: 48, height: 48, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="gift" color={C.white} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: F.body, fontWeight: '900', color: C.text }}>{r.title}</Text>
              <Text style={{ fontSize: F.small, color: C.sub }}>
                {r.price} a ticket · Draw {r.draw_short}
              </Text>
            </View>
            <Tag label={r.selling ? 'ON SALE' : r.status === 'drawn' ? 'DRAWN' : 'CLOSED'} kind={r.selling ? 'red' : 'line'} />
          </View>
        </Card>
      ))}
      <Note>Raffles are run by the group under their state's rules. You must be 18 or over to buy tickets.</Note>
    </>
  );
}
