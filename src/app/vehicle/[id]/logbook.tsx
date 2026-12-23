import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { LogEntry as Entry } from '../../../components/LogEntry';
import { Btn, Card, Empty, ErrorBox, Icon, Loading, Note, Screen, Section, Toggle } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { openPrivateFile } from '../../../lib/files';
import { money } from '../../../lib/format';
import { useSession } from '../../../lib/session';
import { C, F, S } from '../../../lib/theme';
import type { Log } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

export default function Logbook() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, refreshMe } = useSession();
  const v = me?.vehicles.find((x) => String(x.id) === id);
  const { data, error, loading, refreshing, pull, reload } = useLoad(() => api.get<{ logs: Log[] }>(`vehicles/${id}/logs`), [id]);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [costs, setCosts] = useState(true);
  const [notes, setNotes] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [busyId, setBusyId] = useState(0);

  const logs = data?.logs ?? [];
  const pending = logs.filter((l) => l.status === 'pending');
  const done = logs.filter((l) => l.status === 'approved');
  const total = done.reduce((n, l) => n + (l.cost || 0), 0);

  const review = async (l: Log, action: 'accept' | 'decline') => {
    setBusyId(l.id);
    try {
      const r = await api.post<{ message?: string }>(`logs/${l.id}/review`, { action });
      if (r?.message) Alert.alert(action === 'accept' ? 'Accepted' : 'Declined', r.message);
      await reload();
      refreshMe();
    } catch (e) {
      Alert.alert('Could not save', errorText(e));
    } finally {
      setBusyId(0);
    }
  };

  const pdf = async () => {
    setPdfBusy(true);
    try {
      await openPrivateFile(`vehicles/${id}/logbook-pdf?costs=${costs ? 1 : 0}&notes=${notes ? 1 : 0}`, `Logbook-${v?.rego ?? id}.pdf`);
    } catch (e) {
      Alert.alert('Logbook PDF', errorText(e));
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <Screen
      title={`Logbook${v ? ' · ' + v.rego : ''}`}
      back
      refreshing={refreshing}
      onRefresh={pull}
      footer={<Btn label="Add an entry" icon="plus" onPress={() => router.push({ pathname: '/vehicle/[id]/log-new', params: { id } })} />}
    >
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}

      {pending.length ? (
        <Section title="Waiting for you">
          <Note kind="warn">A workshop added these. They only go in your logbook if you accept them.</Note>
          {pending.map((l) => (
            <Card key={l.id}>
              <Entry l={l} />
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                <Btn small label="Accept" icon="check" busy={busyId === l.id} onPress={() => review(l, 'accept')} style={{ flex: 1 }} />
                <Btn small kind="line" label="Decline" disabled={busyId === l.id} onPress={() => review(l, 'decline')} style={{ flex: 1 }} />
              </View>
            </Card>
          ))}
        </Section>
      ) : null}

      {data ? (
        <Section title={`History${done.length ? ` · ${done.length} entr${done.length === 1 ? 'y' : 'ies'} · ${money(total, false)}` : ''}`}>
          {done.length ? (
            <View>
              {done.map((l) => (
                <Pressable
                  key={l.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/vehicle/[id]/log/[logId]', params: { id, logId: String(l.id) } })}
                  style={({ pressed }) => [{ backgroundColor: C.white, padding: S.md, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', gap: S.md, alignItems: 'center' }, pressed && { backgroundColor: C.hover }]}
                >
                  <View style={{ flex: 1 }}>
                    <Entry l={l} />
                  </View>
                  <Icon name="chevron-right" color={C.faint} />
                </Pressable>
              ))}
            </View>
          ) : (
            <Empty icon="book-open" title="No entries yet" body="Add services, repairs, tyres and rego renewals. A full logbook helps when you sell." />
          )}
        </Section>
      ) : null}

      {done.length ? (
        <Section title="Logbook PDF">
          {pdfOpen ? (
            <Card>
              <Toggle label="Include costs" value={costs} onChange={setCosts} />
              <Toggle label="Include notes" value={notes} onChange={setNotes} />
              <Btn icon="download" label="Make the PDF" busy={pdfBusy} onPress={pdf} />
              <Text style={{ fontSize: F.small, color: C.sub }}>Each PDF has a code buyers can check on the Reggie Alerts website.</Text>
            </Card>
          ) : (
            <Btn kind="line" icon="file-text" label="Download or share your logbook" onPress={() => setPdfOpen(true)} />
          )}
        </Section>
      ) : null}
    </Screen>
  );
}
