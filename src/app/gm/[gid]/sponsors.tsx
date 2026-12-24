import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Field, Loading, Note, Screen, Section, Tag } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import type { Sponsorship } from '../../../lib/biz';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Offer = Sponsorship & { business: string };
type Res = { items: Offer[]; active: number; payouts: boolean; plus: boolean; spots: { std: { words: string; label: string }; big: { words: string; label: string } }; fee: number; earned: string };

const LABEL: Record<string, string> = { offered: 'NEW OFFER', accepted: 'WAITING FOR PAYMENT', paid: 'PAID', declined: 'DECLINED', expired: 'EXPIRED', withdrawn: 'WITHDRAWN' };

export default function GmSponsors() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<Res>(() => api.get(`groups/manage/${gid}/sponsors`), [gid]);
  return (
    <Screen back title="Sponsor offers" refreshing={refreshing} onRefresh={pull}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data ? (
        <>
          <Card>
            <Text style={{ fontSize: F.small, color: C.sub }}>Earned so far</Text>
            <Text style={{ fontSize: 30, fontWeight: '900', color: C.text }}>{data.earned}</Text>
            <Text style={{ fontSize: F.small, color: C.text }}>
              {data.spots.std.label}: {data.spots.std.words} · {data.spots.big.label}: {data.spots.big.words}
            </Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>Your group keeps {100 - data.fee}% of every paid ad.</Text>
          </Card>
          {!data.payouts ? <Note title="Set up payouts">Connect a bank account on the website (group dashboard → Ads & earnings) so ad money can be paid to your group.</Note> : null}
          {!data.items.length ? <Empty icon="briefcase" title="No offers yet" body="Local businesses can offer to sponsor Events Plus groups. Offers show here for you to accept or decline." /> : null}
          {data.items.length ? (
            <Section title="Offers and ads">
              {data.items.map((s) => (
                <OfferCard key={s.id} s={s} gid={gid} onDone={reload} />
              ))}
            </Section>
          ) : null}
          <Note>Once a business pays, its ad runs for the days it bought. Only Reggie can remove a paid ad.</Note>
        </>
      ) : null}
    </Screen>
  );
}

function OfferCard({ s, gid, onDone }: { s: Offer; gid: string; onDone: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const decide = async (act: 'accept' | 'decline') => {
    setBusy(act);
    try {
      const r = await api.post<{ message: string }>(`groups/manage/${gid}/sponsor/${s.id}`, { act, note });
      Alert.alert('Sponsor offer', r.message);
      onDone();
    } catch (e) {
      Alert.alert('Sorry', errorText(e));
    } finally {
      setBusy('');
    }
  };
  return (
    <Card style={s.status === 'offered' ? { borderColor: C.red } : undefined}>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Tag label={s.running ? 'RUNNING NOW' : LABEL[s.status] || s.status.toUpperCase()} kind={s.status === 'offered' || s.running ? 'red' : 'line'} />
        <Tag label={s.kind === 'big' ? 'FEATURED' : 'STANDARD'} />
      </View>
      <Text style={{ fontWeight: '900', fontSize: F.body, color: C.text }}>{s.business}</Text>
      {s.image ? <Image source={{ uri: s.image }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.hover }} /> : null}
      <Text style={{ fontWeight: '800', color: C.text }}>{s.headline}</Text>
      {s.body ? <Text style={{ fontSize: F.small, color: C.text }}>{s.body}</Text> : null}
      <Text style={{ fontSize: F.small, color: C.sub }}>
        {s.days} days · your group gets {s.group_gets}
        {s.starts ? ` · ${s.starts} to ${s.ends}` : ''}
      </Text>
      {s.status === 'paid' ? (
        <Text style={{ fontSize: F.small, color: C.sub }}>
          {s.views} views · {s.clicks} clicks
        </Text>
      ) : null}
      {s.status === 'offered' ? (
        <View style={{ gap: S.sm }}>
          <Field label="Note to the business" optional value={note} onChangeText={setNote} maxLength={300} />
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Btn label="Accept" icon="check" busy={busy === 'accept'} onPress={() => decide('accept')} style={{ flex: 1 }} />
            <Btn label="Decline" kind="line" busy={busy === 'decline'} onPress={() => decide('decline')} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}
    </Card>
  );
}
