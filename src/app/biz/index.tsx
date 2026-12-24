import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Btn, Empty, ErrorBox, Icon, Item, Loading, Note, Screen, Section, Tag } from '../../components/ui';
import { api } from '../../lib/api';
import type { BizSummary } from '../../lib/biz';
import { openWeb } from '../../lib/checkout';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

export default function BizHome() {
  const { user } = useSession();
  const { data, error, loading, refreshing, reload, pull } = useLoad(() => (user ? api.get<{ businesses: BizSummary[]; listing: string }>('bizdash') : Promise.resolve(null)), [user?.username]);
  const [pick, setPick] = useState(0);

  if (!user)
    return (
      <Screen back title="Business dashboard">
        <SignInPrompt icon="briefcase" title="Your business dashboard" body="Answer quote requests, manage your bookings calendar, reply to reviews and sponsor local car clubs." next="/biz" />
      </Screen>
    );
  if (loading && !data) return <Screen back title="Business dashboard"><Loading /></Screen>;
  if (error) return <Screen back title="Business dashboard"><ErrorBox message={error} onRetry={reload} /></Screen>;

  const list = data?.businesses ?? [];
  if (!list.length)
    return (
      <Screen back title="Business dashboard">
        <Empty
          icon="briefcase"
          title="No business listed yet"
          body="Mechanics, detailers, tyre shops, towing and other car businesses can list for free on Reggie Alerts. Customers can then send you quote requests and book times."
          action={<Btn icon="plus" label="List your business" onPress={() => router.push('/biz/list')} />}
        />
      </Screen>
    );

  const b = list.find((x) => x.id === pick) ?? list[0];
  const p = String(b.id);
  return (
    <Screen back title="Business dashboard" refreshing={refreshing} onRefresh={pull}>
      {list.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {list.map((x) => (
            <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: x.id === b.id }} onPress={() => setPick(x.id)} style={({ pressed }) => ({ borderWidth: 1.5, borderColor: x.id === b.id ? C.red : C.field, backgroundColor: x.id === b.id ? C.red : pressed ? C.hover : C.white, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' })}>
              <Text style={{ fontWeight: '800', fontSize: F.small, color: x.id === b.id ? C.white : C.text }}>{x.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.black, padding: S.lg }}>
        <View style={{ width: 56, height: 56, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {b.logo ? <Image source={{ uri: b.logo }} style={{ width: 56, height: 56 }} /> : <Icon name="tool" color={C.white} size={26} />}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: C.white, fontWeight: '900', fontSize: F.large }}>{b.name}</Text>
          <Text style={{ color: '#BBBBBB', fontSize: F.small }}>{[b.suburb, b.state].filter(Boolean).join(' ')}</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {b.status !== 'publish' ? <Tag label="WAITING FOR APPROVAL" kind="red" /> : <Tag label="LIVE" kind="red" />}
            {b.founding ? <Tag label="FOUNDING BUSINESS" /> : null}
          </View>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <Tile n={b.unread} label="New messages" onPress={() => router.push({ pathname: '/biz/inbox', params: { p } })} />
        {b.calendar || b.waiting ? <Tile n={b.waiting} label="To confirm" onPress={() => router.push({ pathname: '/biz/calendar', params: { p } })} /> : null}
        <Tile n={b.reviews} label="Reviews to answer" onPress={() => router.push({ pathname: '/biz/reviews', params: { p } })} />
      </View>

      <Section title="Manage">
        <Item icon="message-square" title="Messages & quotes" sub="Quote requests and chats with customers" badge={b.unread} onPress={() => router.push({ pathname: '/biz/inbox', params: { p } })} />
        {b.calendar || b.waiting ? <Item icon="calendar" title="Bookings calendar" sub="Open times, booking requests and your week" badge={b.waiting} onPress={() => router.push({ pathname: '/biz/calendar', params: { p } })} /> : null}
        <Item icon="star" title="Reviews" sub="Read and reply to customer reviews" badge={b.reviews} onPress={() => router.push({ pathname: '/biz/reviews', params: { p } })} />
        {b.sponsor || b.sponsoring ? <Item icon="users" title="Sponsor a local group" sub="Put your ad in front of local car clubs" onPress={() => router.push({ pathname: '/biz/sponsor', params: { p } })} /> : null}
        <Item icon="edit-3" title="Edit business details" sub="Name, logo, description, hours, contact details" onPress={() => router.push({ pathname: '/biz/edit', params: { id: p } })} />
        <Item icon="credit-card" title="Listing subscription" sub="Your plan, and paying through the app store" onPress={() => router.push('/biz/subscription')} />
        <Item icon="book" title="Customer logbooks" sub="Add your work to customers' digital logbooks" onPress={() => router.push('/biz/logbooks')} />
        <Item icon="external-link" title="View your listing" sub="How customers see you in the directory" onPress={() => openWeb(b.url)} />
      </Section>
      <Btn kind="line" icon="plus" label="List another business" onPress={() => router.push('/biz/list')} />
      <Note>Customers only ever see your business name. You see their username, never their real name.</Note>
    </Screen>
  );
}

function Tile({ n, label, onPress }: { n: number; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${n} ${label}`} onPress={onPress} style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? C.hover : C.white, borderWidth: 1.5, borderColor: n ? C.red : C.line, padding: S.md, gap: 2, minHeight: 86 })}>
      <Text style={{ fontSize: 30, fontWeight: '900', color: n ? C.red : C.text }}>{n}</Text>
      <Text style={{ fontSize: F.small, color: C.sub, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
