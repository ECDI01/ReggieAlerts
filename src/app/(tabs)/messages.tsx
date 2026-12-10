import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { SignInPrompt } from '../../components/SignInPrompt';
import { Badge, Button, Card, Choice, Empty, Loading, Notice, P, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cache } from '../../lib/cache';
import { ago } from '../../lib/helpers';
import { useLoad } from '../../lib/useLoad';
import { colors, radius, space } from '../../lib/theme';

type Folder = 'all' | 'cars' | 'sales' | 'enquiries' | 'team';

/** Messages: everything sent to this member, in folders (same as My Garage > Messages on the website). */
function MessagesInner() {
  const params = useLocalSearchParams<{ f?: string }>();
  const { me, config, refreshMe } = useAuth();
  const brand = String(config?.brand ?? 'Reggie Alerts');
  const c = me?.messages ?? {};
  const [folder, setFolder] = useState<Folder>((params.f as Folder) || 'all');

  useEffect(() => {
    if (params.f) setFolder(params.f as Folder);
  }, [params.f]);

  const folders: { value: string; label: string }[] = [
    { value: 'all', label: `All${c.total ? ` (${c.total})` : ''}` },
    { value: 'cars', label: `About my cars${c.cars ? ` (${c.cars})` : ''}` },
    { value: 'sales', label: `Car sales${c.sales ? ` (${c.sales})` : ''}` },
  ];
  if (c.has_biz) folders.push({ value: 'enquiries', label: `Business${c.enquiries ? ` (${c.enquiries})` : ''}` });
  if (c.has_team || folder === 'team') folders.push({ value: 'team', label: `${brand} team${c.team ? ` (${c.team})` : ''}` });

  const loader = async () => {
    refreshMe();
    if (folder === 'cars') return api.get('inbox');
    if (folder === 'sales') return api.get('sale-threads');
    if (folder === 'enquiries') return api.get('messages/enquiries');
    if (folder === 'team') return api.get('messages/team');
    return api.get('messages');
  };
  const { data, loading, error, reload, refresh, refreshing } = useLoad(loader, [folder]);

  const openItem = (kind: string, id: number) => {
    if (kind === 'sales') router.push({ pathname: '/sales/thread/[id]', params: { id: String(id) } });
    else setFolder(kind as Folder);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Choice options={folders} value={folder} onChange={(v: string) => setFolder(v as Folder)} />
      </ScrollView>
      {folder === 'cars' ? (
        <Button title="Message safety: pause, blocked senders" kind="outline" icon="shield-outline" onPress={() => router.push('/messages/safety')} />
      ) : null}
      {loading ? <Loading /> : null}
      {error ? <Notice text={error} onRetry={reload} /> : null}
      {!loading && data ? (
        <>
          {folder === 'all' ? <AllList items={data.items ?? []} brand={brand} onOpen={openItem} /> : null}
          {folder === 'cars' ? <CarList items={data.messages ?? []} /> : null}
          {folder === 'sales' ? <SaleList items={data.threads ?? []} /> : null}
          {folder === 'enquiries' ? <EnquiryList items={data.enquiries ?? []} /> : null}
          {folder === 'team' ? <TeamList items={data.messages ?? []} brand={brand} /> : null}
        </>
      ) : null}
    </Screen>
  );
}

function Row({ tag, tagKind, title, sub, when, unread, onPress }: { tag: string; tagKind?: any; title: string; sub?: string; when?: string; unread?: boolean; onPress?: () => void }) {
  return (
    <Card onPress={onPress} style={unread ? { borderLeftWidth: 4, borderLeftColor: colors.magenta } : undefined}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <Badge text={tag} kind={tagKind ?? 'dark'} />
        <Text style={{ color: colors.muted, fontSize: 12 }}>{when}</Text>
      </View>
      <Text style={{ fontSize: 15, fontWeight: unread ? '800' : '600', color: colors.text }}>{title}</Text>
      {sub ? <P muted numberOfLines={2} style={{ marginTop: 2 }}>{sub}</P> : null}
    </Card>
  );
}

function AllList({ items, brand, onOpen }: { items: any[]; brand: string; onOpen: (k: string, id: number) => void }) {
  if (!items.length) return <Empty icon="chatbubbles-outline" title="No messages yet" text="Messages about your cars, car sale chats and replies from our team all land here, and on your phone." />;
  const tag: Record<string, string> = { cars: 'Car', sales: 'Car sale', enquiries: 'Business', team: `${brand} team` };
  return (
    <>
      {items.map((m) => (
        <Row
          key={`${m.kind}-${m.id}`}
          tag={m.kind === 'cars' ? String(m.label ?? String(m.title).split(' - ')[0]) : tag[m.kind] ?? m.kind}
          tagKind={m.kind === 'cars' ? 'magenta' : 'dark'}
          title={m.kind === 'cars' && m.rego ? `About ${m.rego}` : String(m.title)}
          sub={m.preview}
          when={ago(m.at)}
          unread={!!m.unread}
          onPress={() => onOpen(m.kind, m.id)}
        />
      ))}
    </>
  );
}

function CarList({ items }: { items: any[] }) {
  if (!items.length) return <Empty icon="car-outline" title="No messages about your cars" text="When someone spots something about your car, it lands here and on your phone." />;
  return (
    <>
      {items.map((m) => (
        <Row
          key={m.id}
          tag={String(m.type)}
          tagKind={m.status === 'fake' ? 'warn' : 'magenta'}
          title={String(m.vehicle)}
          sub={m.body}
          when={ago(m.received)}
          unread={m.status === 'unread'}
          onPress={() => {
            cache.set(`carmsg-${m.id}`, m);
            router.push({ pathname: '/messages/car/[id]', params: { id: String(m.id) } });
          }}
        />
      ))}
    </>
  );
}

function SaleList({ items }: { items: any[] }) {
  if (!items.length) return <Empty icon="pricetags-outline" title="No car sale chats" text="Chats with buyers and sellers show here." />;
  return (
    <>
      {items.map((t) => (
        <Row
          key={t.id}
          tag={t.role === 'selling' ? 'Selling' : 'Buying'}
          tagKind={t.role === 'selling' ? 'ok' : 'magenta'}
          title={`${t.title}${t.with ? ` (with ${t.with})` : ''}`}
          sub={t.last}
          when={ago(t.at)}
          unread={t.unread > 0}
          onPress={() => router.push({ pathname: '/sales/thread/[id]', params: { id: String(t.id) } })}
        />
      ))}
    </>
  );
}

function EnquiryList({ items }: { items: any[] }) {
  if (!items.length) return <Empty icon="storefront-outline" title="No enquiries yet" text="Quote requests and messages sent to your business show here, and are emailed to your business too." />;
  return (
    <>
      {items.map((e) => {
        const facts: [string, string][] = [
          ['Business', e.business],
          ['Phone', e.phone],
          ['Email', e.email],
          ['Vehicle', e.vehicle],
          ['Service', e.service],
          ['When', e.preferred],
        ].filter(([, v]) => v) as [string, string][];
        return (
          <Card key={e.id} style={e.unread ? { borderLeftWidth: 4, borderLeftColor: colors.magenta } : undefined}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Badge text={e.kind === 'quote' ? 'Quote request' : 'Message'} kind="magenta" />
              <Text style={{ color: colors.muted, fontSize: 12 }}>{ago(e.at)}</Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: '800', marginTop: 6 }}>{e.name}</Text>
            <P style={{ marginVertical: 6 }}>{e.message}</P>
            {facts.map(([k, v]) => (
              <View key={k} style={{ flexDirection: 'row', gap: 10, paddingVertical: 2 }}>
                <Text style={{ width: 70, color: colors.muted }}>{k}</Text>
                <Text style={{ flex: 1, color: colors.text }}>{v}</Text>
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: space.md }}>
              {e.email ? (
                <Button
                  style={{ flex: 1 }}
                  title="Reply by email"
                  onPress={() => Linking.openURL(`mailto:${e.email}?subject=${encodeURIComponent(`Re: your ${e.kind === 'quote' ? 'quote request' : 'message'} to ${e.business}`)}`)}
                />
              ) : null}
              {e.phone ? <Button style={{ flex: 1 }} title="Call" kind="outline" onPress={() => Linking.openURL(`tel:${String(e.phone).replace(/\s+/g, '')}`)} /> : null}
            </View>
          </Card>
        );
      })}
    </>
  );
}

function TeamList({ items, brand }: { items: any[]; brand: string }) {
  if (!items.length) {
    return (
      <>
        <Empty icon="mail-outline" title={`No messages with the ${brand} team`} />
        <Button title={`Message the ${brand} team`} kind="outline" onPress={() => router.push('/contact')} />
      </>
    );
  }
  return (
    <>
      {items.map((m) => (
        <Card key={m.id} style={m.unread ? { borderLeftWidth: 4, borderLeftColor: colors.magenta } : undefined}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Badge text={String(m.subject)} />
            <Text style={{ color: colors.muted, fontSize: 12 }}>{ago(m.sent)}</Text>
          </View>
          <View style={{ backgroundColor: colors.page, borderRadius: radius.md, padding: space.md, marginTop: space.sm }}>
            <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 4 }}>You</Text>
            <P>{m.message}</P>
          </View>
          {m.reply ? (
            <View style={{ backgroundColor: colors.magentaTint, borderRadius: radius.md, padding: space.md, marginTop: space.sm }}>
              <Text style={{ fontSize: 12, color: colors.magentaDark, marginBottom: 4 }}>
                {m.replied_by || `${brand} team`} · {ago(m.replied_at)}
              </Text>
              <P>{m.reply}</P>
            </View>
          ) : (
            <P muted style={{ marginTop: space.sm }}>Waiting for a reply. We usually answer within one business day.</P>
          )}
        </Card>
      ))}
      <Button title={`Message the ${brand} team`} kind="outline" onPress={() => router.push('/contact')} />
    </>
  );
}

export default function Messages() {
  const { signedIn } = useAuth();
  if (!signedIn) {
    return <SignInPrompt icon="chatbubbles-outline" title="Your messages" text="Sign in to see messages about your cars, car sale chats and replies from our team." />;
  }
  return <MessagesInner />;
}
