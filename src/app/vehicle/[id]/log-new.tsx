import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Btn, Chips, DateField, Field, FormError, Icon, Screen, Section } from '../../../components/ui';
import { api, errorText, Upload } from '../../../lib/api';
import { pickPhotoOrPdf } from '../../../lib/files';
import { today } from '../../../lib/format';
import { C, F, S } from '../../../lib/theme';

const LOG_TYPES = ['Logbook service', 'Oil & filter', 'Tyres', 'Tyre rotation', 'Wheel alignment', 'Brakes', 'Battery', 'Rego renewal', 'Safety certificate (RWC)', 'Insurance', 'Air-con', 'Repair', 'Detailing', 'Other'];

export default function NewLog() {
  const { id, shop } = useLocalSearchParams<{ id: string; shop?: string }>();
  const [date, setDate] = useState(today());
  const [types, setTypes] = useState<string[]>([]);
  const [odometer, setOdometer] = useState('');
  const [cost, setCost] = useState('');
  const [provider, setProvider] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<Upload[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    if (!types.length) return setErr('Tick at least one type of work.');
    setErr('');
    setBusy(true);
    try {
      await api.form(
        `vehicles/${id}/logs`,
        { date, types, odometer: odometer.replace(/\D/g, ''), cost: cost.replace(/[^0-9.]/g, ''), provider: provider.trim(), notes: notes.trim() },
        files.map((f) => ['files[]', f] as [string, Upload]),
      );
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={shop ? 'Add to customer logbook' : 'New logbook entry'} back footer={<Btn label="Save entry" busy={busy} onPress={save} />}>
      <DateField label="Date" value={date} onChange={setDate} />
      <Chips label="Type of work (tick all that apply)" options={LOG_TYPES} value={types} onChange={setTypes} multi />
      <View style={{ flexDirection: 'row', gap: S.md }}>
        <View style={{ flex: 1 }}>
          <Field label="Odometer" value={odometer} onChangeText={setOdometer} keyboardType="number-pad" placeholder="km" optional />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Cost" value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="$" optional />
        </View>
      </View>
      {shop ? null : <Field label="Who did the work" value={provider} onChangeText={setProvider} placeholder="e.g. Smith's Auto, or Me" optional />}
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Parts replaced, next service due…" optional />

      <Section title={`Receipts and photos (${files.length} of 5)`}>
        <View style={{ gap: S.sm }}>
          {files.map((f, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, padding: S.md, borderWidth: 1.5, borderColor: C.line }}>
              <Icon name="paperclip" />
              <Text style={{ flex: 1, fontSize: F.small, color: C.text }} numberOfLines={1}>
                {f.name}
              </Text>
              <Pressable accessibilityLabel="Remove file" hitSlop={10} onPress={() => setFiles(files.filter((_, j) => j !== i))}>
                <Icon name="x" color={C.red} />
              </Pressable>
            </View>
          ))}
          {files.length < 5 ? (
            <Btn
              kind="line"
              icon="paperclip"
              label="Add a receipt or photo"
              onPress={async () => {
                const f = await pickPhotoOrPdf();
                if (f) setFiles([...files, f]);
              }}
            />
          ) : null}
          <Text style={{ fontSize: F.small, color: C.sub }}>Only you can see these.</Text>
        </View>
      </Section>
      <FormError message={err} />
    </Screen>
  );
}
