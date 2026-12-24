import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Icon, Loading, Note, Screen, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { openWeb } from '../../../lib/checkout';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Order = { id: number; user: string; qty: number; amount: string; ref: string; status: 'pending' | 'paid' | 'void' | string; numbers: number[]; when: string };
type Raffle = {
  id: number;
  title: string;
  price: string;
  sold: number;
  draw: string;
  draw_short: string;
  status: 'draft' | 'open' | 'closed' | 'drawn' | string;
  pay_mode: string;
  pending: number;
  raised: string;
  buyers: number;
  drawn_count: number;
  prize_count: number;
  draw_due: boolean;
  url: string;
  winners: { id: number; prize: string; number: number; user: string; status: string }[];
};

const STATUS: Record<string, string> = { draft: 'DRAFT', open: 'ON SALE', closed: 'SALES CLOSED', drawn: 'DRAWN' };

export default function GmRaffles() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<{ items: Raffle[] }>(() => api.get(`groups/manage/${gid}/raffles`), [gid]);
  return (
    <Screen back title="Raffles" refreshing={refreshing} onRefresh={pull}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.items.length ? <Empty icon="gift" title="No raffles yet" body="Set up a raffle on the website (group dashboard → Raffles), then manage sales and the draw here." /> : null}
      {data?.items.map((r) => (
        <RaffleCard key={r.id} r={r} gid={gid} onChange={reload} />
      ))}
      <Note>You're responsible for running raffles under your state's rules, including any permit.</Note>
    </Screen>
  );
}

function RaffleCard({ r, gid, onChange }: { r: Raffle; gid: string; onChange: () => void }) {
  const [busy, setBusy] = useState('');
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [open, setOpen] = useState(false);

  const call = async (key: string, path: string, body?: Record<string, unknown>) => {
    setBusy(key);
    try {
      const res = await api.post<{ message?: string }>(path, body);
      if (res.message) Alert.alert(r.title, res.message);
      onChange();
      if (open) loadOrders();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  const loadOrders = async () => {
    try {
      const d = await api.get<{ orders: Order[] }>(`groups/manage/${gid}/raffle/${r.id}`);
      setOrders(d.orders);
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    }
  };
  const toggle = () => {
    if (!open && !orders) loadOrders();
    setOpen(!open);
  };
  const confirm = (title: string, body: string, go: () => void) => Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', onPress: go }]);
  const base = `groups/manage/${gid}/raffle/${r.id}`;

  return (
    <Card style={r.pending || (r.draw_due && r.status !== 'drawn') ? { borderColor: C.red } : undefined}>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Tag label={STATUS[r.status] || r.status.toUpperCase()} kind={r.status === 'open' ? 'red' : 'line'} />
        {r.pending ? <Tag label={`${r.pending} TO CONFIRM`} kind="red" /> : null}
      </View>
      <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{r.title}</Text>
      <Text style={{ fontSize: F.small, color: C.sub }}>
        {r.price} a ticket · {r.sold} sold to {r.buyers} people · {r.raised} raised · draw {r.draw_short}
      </Text>
      {r.winners?.length ? (
        <View style={{ gap: 2 }}>
          {r.winners
            .filter((w) => w.status !== 'redrawn')
            .map((w) => (
              <Text key={w.id} style={{ fontSize: F.small, color: C.text }}>
                {w.prize}: ticket {w.number} · {w.user}
              </Text>
            ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: S.sm, flexWrap: 'wrap' }}>
        {r.status === 'draft' ? <Btn small label="Open sales" busy={busy === 'open'} onPress={() => call('open', `${base}/status`, { status: 'open' })} /> : null}
        {r.status === 'open' ? <Btn small kind="line" label="Close sales" busy={busy === 'close'} onPress={() => confirm('Close ticket sales?', 'Nobody can buy more tickets after this.', () => call('close', `${base}/status`, { status: 'closed' }))} /> : null}
        {r.status !== 'drawn' && r.draw_due && r.sold ? <Btn small label="Run the draw" icon="shuffle" busy={busy === 'draw'} onPress={() => confirm('Run the draw now?', 'Winners are picked at random from paid tickets, and everyone who bought a ticket is told.', () => call('draw', `${base}/draw`))} /> : null}
        <Btn small kind="ghost" label="Edit on website" onPress={() => openWeb(r.url)} />
      </View>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} color={C.sub} />
        <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{open ? 'Hide ticket orders' : 'Show ticket orders'}</Text>
      </Pressable>
      {open ? (
        orders ? (
          orders.length ? (
            orders.map((o) => (
              <View key={o.id} style={{ backgroundColor: C.page, padding: S.sm, gap: 4 }}>
                <Text style={{ fontWeight: '800', color: C.text }}>
                  {o.user} · {o.qty} ticket{o.qty === 1 ? '' : 's'} · {o.amount}
                </Text>
                <Text style={{ fontSize: 12, color: C.sub }}>
                  Ref {o.ref} · {o.when}
                  {o.numbers?.length ? ` · numbers ${o.numbers.join(', ')}` : ''}
                </Text>
                {o.status === 'pending' ? (
                  <View style={{ flexDirection: 'row', gap: S.sm }}>
                    <Btn small label="Mark paid" busy={busy === 'p' + o.id} onPress={() => call('p' + o.id, `${base}/order/${o.id}`, { act: 'paid' })} />
                    <Btn small kind="line" label="Cancel order" busy={busy === 'v' + o.id} onPress={() => confirm('Cancel this order?', 'The tickets are released.', () => call('v' + o.id, `${base}/order/${o.id}`, { act: 'void' }))} />
                  </View>
                ) : (
                  <Text style={{ fontSize: 12, fontWeight: '800', color: o.status === 'paid' ? C.text : C.sub }}>{o.status.toUpperCase()}</Text>
                )}
              </View>
            ))
          ) : (
            <Text style={{ fontSize: F.small, color: C.sub }}>No orders yet.</Text>
          )
        ) : (
          <Loading />
        )
      ) : null}
    </Card>
  );
}
