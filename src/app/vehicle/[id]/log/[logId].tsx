import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Item, Loading, Screen, Section, Tag } from '../../../../components/ui';
import { api, errorText } from '../../../../lib/api';
import { openPrivateFile } from '../../../../lib/files';
import { day, km, money } from '../../../../lib/format';
import { C, F, S } from '../../../../lib/theme';
import type { Log } from '../../../../lib/types';
import { useLoad } from '../../../../lib/useLoad';

export default function LogDetail() {
  const { id, logId } = useLocalSearchParams<{ id: string; logId: string }>();
  const { data, error, loading, reload } = useLoad(() => api.get<{ logs: Log[] }>(`vehicles/${id}/logs`), [id]);
  const l = data?.logs.find((x) => String(x.id) === logId);
  const [opening, setOpening] = useState(-1);

  const remove = () =>
    Alert.alert('Delete this entry?', 'It will be removed from your logbook for good, with its receipts.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`logs/${logId}`);
            router.back();
          } catch (e) {
            Alert.alert('Could not delete', errorText(e));
          }
        },
      },
    ]);

  const open = async (i: number, f: { name: string }) => {
    setOpening(i);
    try {
      const mime = /\.pdf$/i.test(f.name) ? 'application/pdf' : /\.png$/i.test(f.name) ? 'image/png' : 'image/jpeg';
      await openPrivateFile(`logs/${logId}/file?f=${i}`, f.name || `receipt-${i + 1}`, mime);
    } catch (e) {
      Alert.alert('Could not open the file', errorText(e));
    } finally {
      setOpening(-1);
    }
  };

  return (
    <Screen title="Logbook entry" back>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !l ? <Empty title="Entry not found" /> : null}
      {l ? (
        <>
          <Card>
            <Text style={{ fontSize: F.small, fontWeight: '800', color: C.sub }}>{day(l.date)}</Text>
            <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>{l.types.join(', ') || l.type}</Text>
            {l.by_mechanic ? <Tag label={`ADDED BY ${l.author.toUpperCase()}`} /> : null}
            <View style={{ gap: 8 }}>
              <Row k="Odometer" v={l.odometer ? km(l.odometer) : '–'} />
              <Row k="Cost" v={l.cost ? money(l.cost) : '–'} />
              <Row k="Done by" v={l.provider || '–'} />
            </View>
            {l.notes ? <Text style={{ fontSize: F.body, color: C.text, lineHeight: 22 }}>{l.notes}</Text> : null}
          </Card>
          {l.files?.length ? (
            <Section title="Receipts and photos">
              <View>
                {l.files.map((f, i) => (
                  <Item key={i} icon="paperclip" title={f.name || `File ${i + 1}`} sub={opening === i ? 'Opening…' : 'Tap to open or share'} onPress={() => open(i, f)} />
                ))}
              </View>
            </Section>
          ) : null}
          <Btn kind="ghost" icon="trash-2" label="Delete this entry" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: S.md }}>
      <Text style={{ width: 90, fontSize: F.small, color: C.sub, fontWeight: '700' }}>{k}</Text>
      <Text style={{ flex: 1, fontSize: F.body, color: C.text }}>{v}</Text>
    </View>
  );
}
