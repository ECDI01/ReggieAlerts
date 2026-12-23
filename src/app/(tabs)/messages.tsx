import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Empty, ErrorBox, Icon, IconName, Loading, Screen, Tag } from '../../components/ui';
import { when } from '../../lib/format';
import { Kind, loadAll, MsgItem, openPath } from '../../lib/messages';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

const ICON: Record<Kind, IconName> = { cars: 'truck', biz: 'tool', sales: 'tag', enquiries: 'briefcase', team: 'life-buoy' };

export default function Messages() {
  const { user, refreshMe } = useSession();
  const [folder, setFolder] = useState<'all' | Kind>('all');
  const { data, error, loading, refreshing, pull, reload } = useLoad(async () => {
    if (!user) return null;
    const r = await loadAll();
    refreshMe();
    return r;
  }, [user?.username]);

  if (!user)
    return (
      <Screen title="Messages">
        <SignInPrompt icon="message-square" title="Your messages" body="Messages about your cars, chats with businesses, car sale chats and replies from the Reggie Alerts team, all in one place." next="/messages" />
      </Screen>
    );

  const c = data?.counts;
  const folders: { key: 'all' | Kind; label: string; n: number; show: boolean }[] = [
    { key: 'all', label: 'All', n: (c?.total ?? 0) + (data?.biz ?? 0), show: true },
    { key: 'cars', label: 'My cars', n: c?.cars ?? 0, show: true },
    { key: 'biz', label: 'Businesses', n: data?.biz ?? 0, show: !!data?.hasBizChats },
    { key: 'sales', label: 'Car sales', n: c?.sales ?? 0, show: true },
    { key: 'enquiries', label: 'Enquiries', n: c?.enquiries ?? 0, show: !!c?.has_biz },
    { key: 'team', label: 'Reggie team', n: c?.team ?? 0, show: !!c?.has_team },
  ];
  const items = (data?.items ?? []).filter((m) => folder === 'all' || m.kind === folder);

  return (
    <Screen title="Messages" pad={false} refreshing={refreshing} onRefresh={pull}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.folders}>
        {folders
          .filter((f) => f.show)
          .map((f) => {
            const on = folder === f.key;
            return (
              <Pressable key={f.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setFolder(f.key)} style={({ pressed }) => [st.folder, pressed && !on && { backgroundColor: C.hover }, on && st.folderOn]}>
                <Text style={[st.folderText, on && { color: C.white }]}>{f.label}</Text>
                {f.n ? (
                  <View style={[st.count, on && { backgroundColor: C.white }]}>
                    <Text style={[st.countText, on && { color: C.red }]}>{f.n > 99 ? '99+' : f.n}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
      </ScrollView>
      <View style={{ paddingHorizontal: S.lg, gap: S.md }}>
        {loading && !data ? <Loading /> : null}
        {error ? <ErrorBox message={error} onRetry={reload} /> : null}
        {data && !items.length ? (
          <Empty
            icon="message-square"
            title="Nothing here yet"
            body={folder === 'cars' ? 'When someone looks up your plate and messages you, it shows here.' : folder === 'sales' ? 'Chats with buyers and sellers show here.' : 'Your messages will show here.'}
          />
        ) : null}
      </View>
      {items.length ? (
        <View>
          {items.map((m) => (
            <Row key={`${m.kind}-${m.id}`} m={m} />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function Row({ m }: { m: MsgItem }) {
  const pic = m.photo || m.logo;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${m.unread ? 'Unread. ' : ''}${m.title}. ${m.preview}`} onPress={() => router.push(openPath(m) as any)} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.hover }]}>
      <View style={st.pic}>{pic ? <Image source={{ uri: pic }} style={StyleSheet.absoluteFill} /> : <Icon name={ICON[m.kind]} size={20} color={C.white} />}</View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Text numberOfLines={1} style={[st.title, m.unread && { fontWeight: '900' }]}>
            {m.title}
          </Text>
          <Text style={st.time}>{when(m.at).split(',')[0]}</Text>
        </View>
        {m.tag && m.tag !== 'MESSAGE' ? <Tag label={m.tag} kind={m.tag === 'BOOKED' || m.tag === 'QUOTE' ? 'red' : 'line'} /> : null}
        <Text numberOfLines={2} style={[st.preview, m.unread && { color: C.text }]}>
          {m.preview}
        </Text>
      </View>
      {m.unread ? <View style={st.dot} accessibilityElementsHidden /> : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  folders: { gap: 8, padding: S.lg },
  folder: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, paddingHorizontal: 12, minHeight: 40 },
  folderOn: { backgroundColor: C.red, borderColor: C.red },
  folderText: { fontSize: F.small, fontWeight: '800', color: C.text },
  count: { minWidth: 20, height: 20, paddingHorizontal: 5, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 11, fontWeight: '900', color: C.white },
  row: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start', backgroundColor: C.white, paddingHorizontal: S.lg, paddingVertical: S.md, borderBottomWidth: 1, borderBottomColor: C.line },
  pic: { width: 44, height: 44, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  title: { flex: 1, fontSize: F.body, fontWeight: '700', color: C.text },
  time: { fontSize: 12, color: C.faint },
  preview: { fontSize: F.small, color: C.sub, lineHeight: 18 },
  dot: { width: 10, height: 10, backgroundColor: C.red, marginTop: 6 },
});
