import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Btn, Field, FormError, H1, Note, P, Plate, Screen } from '../../../components/ui';
import { api, errorText, Upload } from '../../../lib/api';
import { pickPhotoOrPdf } from '../../../lib/files';
import { useSession } from '../../../lib/session';

export default function Verify() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, refreshMe } = useSession();
  const v = me?.vehicles.find((x) => String(x.id) === id);
  const [doc, setDoc] = useState<Upload | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async () => {
    if (!doc) return setErr('Add a photo or PDF of your latest rego renewal.');
    setBusy(true);
    setErr('');
    try {
      const r = await api.form<{ message: string }>(`vehicles/${id}/verify`, { note: note.trim() }, [['document', doc]]);
      await refreshMe();
      Alert.alert('Sent', r.message);
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Proof of ownership" back>
      {v ? <Plate rego={v.rego} state={v.state} /> : null}
      <H1>Show it's your car</H1>
      <P sub>Upload your latest rego renewal (a photo or PDF). The plate and your name on it should be readable. Only our team sees it.</P>
      <Btn kind="line" icon={doc ? 'check' : 'paperclip'} label={doc ? doc.name || 'File added' : 'Add rego renewal'} onPress={async () => { const d = await pickPhotoOrPdf(); if (d) setDoc(d); }} />
      <Field label="Anything we should know" value={note} onChangeText={setNote} multiline maxLength={500} optional />
      <Note>We usually check within a day and let you know.</Note>
      <FormError message={err} />
      <Btn label="Send for checking" busy={busy} onPress={send} />
    </Screen>
  );
}
