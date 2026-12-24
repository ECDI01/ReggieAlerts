import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { Stars } from '../../components/Stars';
import { Btn, Card, Empty, ErrorBox, Loading, Note, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import type { BizReview } from '../../lib/biz';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

export default function BizReviews() {
  const { p } = useLocalSearchParams<{ p: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad(() => api.get<{ reviews: BizReview[] }>('bizdash/reviews', { provider: p }), [p]);
  const list = data?.reviews ?? [];
  const avg = list.length ? list.reduce((n, r) => n + r.rating, 0) / list.length : 0;
  return (
    <Screen back title="Reviews" refreshing={refreshing} onRefresh={pull}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !list.length ? <Empty icon="star" title="No reviews yet" body="Customers who've dealt with you can leave a review on your listing." /> : null}
      {list.length ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <Text style={{ fontSize: 40, fontWeight: '900', color: C.text }}>{avg.toFixed(1)}</Text>
            <View style={{ gap: 4 }}>
              <Stars rating={avg} size={20} bare />
              <Text style={{ fontSize: F.small, color: C.sub }}>
                {list.length} review{list.length === 1 ? '' : 's'}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}
      {list.map((r) => (
        <ReviewCard key={r.id} r={r} onDone={reload} />
      ))}
      {list.length ? <Note>Keep replies polite and about the job. Never share a customer's details. Reviews that break the rules can be reported from your listing on the website.</Note> : null}
    </Screen>
  );
}

function ReviewCard({ r, onDone }: { r: BizReview; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(r.reply);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      await api.post(`bizdash/review/${r.id}/reply`, { text });
      setOpen(false);
      onDone();
    } catch (e) {
      Alert.alert('Not saved', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={!r.reply ? { borderColor: C.red } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Stars rating={r.rating} size={16} bare />
        <Text style={{ marginLeft: 'auto', fontSize: 12, color: C.sub }}>{r.when}</Text>
      </View>
      <Text style={{ fontWeight: '900', color: C.text }}>{r.user}</Text>
      {r.body ? <Text style={{ fontSize: F.body, color: C.text, lineHeight: 22 }}>{r.body}</Text> : null}
      {r.reply && !open ? (
        <View style={{ backgroundColor: C.page, padding: S.md, gap: 4, borderLeftWidth: 0 }}>
          <Text style={{ fontSize: F.small, fontWeight: '900', color: C.text }}>Your reply</Text>
          <Text style={{ fontSize: F.small, color: C.text }}>{r.reply}</Text>
        </View>
      ) : null}
      {open ? (
        <View style={{ gap: S.sm }}>
          <TextInput value={text} onChangeText={setText} multiline maxLength={1000} placeholder="Thank them, or explain what happened" placeholderTextColor={C.faint} accessibilityLabel="Your reply" style={{ minHeight: 100, borderWidth: 1.5, borderColor: C.field, padding: 12, fontSize: F.body, color: C.text, textAlignVertical: 'top', backgroundColor: C.white }} />
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Btn label="Save reply" busy={busy} onPress={save} style={{ flex: 1 }} />
            <Btn label="Cancel" kind="line" onPress={() => setOpen(false)} style={{ flex: 1 }} />
          </View>
        </View>
      ) : (
        <Btn small kind={r.reply ? 'line' : 'red'} icon="corner-down-right" label={r.reply ? 'Edit reply' : 'Reply'} onPress={() => setOpen(true)} style={{ alignSelf: 'flex-start' }} />
      )}
    </Card>
  );
}
