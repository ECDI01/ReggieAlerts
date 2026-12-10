import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Button, Choice, Field, Label, Notice, P, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { LOG_TYPES, toIsoDate, today } from '../../lib/helpers';

/**
 * Add a logbook entry. Used by owners (goes straight in) and by businesses
 * from Customer logbooks (waits for the owner to accept). Type is multi-select.
 */
export default function LogForm() {
  const { vid, biz } = useLocalSearchParams<{ vid: string; biz?: string }>();
  const [f, setF] = useState({ date: today(), odometer: '', cost: '', notes: '', provider: '' });
  const [picked, setPicked] = useState<string[]>([]);
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const addPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: 5 });
    if (!r.canceled && r.assets) setPhotos((p) => [...p, ...r.assets].slice(0, 5));
  };

  const save = async () => {
    if (picked.length === 0) return setError('Choose at least one type of work.');
    setBusy(true);
    setError(null);
    try {
      const files = photos.map((p, i) => ['files[]', { uri: p.uri, name: p.fileName ?? `receipt-${i + 1}.jpg`, type: p.mimeType ?? 'image/jpeg' }] as [string, any]);
      const r = await api.form(`vehicles/${vid}/logs`, { ...f, date: toIsoDate(f.date), types: picked }, files);
      if (biz && r?.message) setError(null);
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: biz ? "Add to customer's logbook" : 'Add logbook entry' }} />
      {biz ? <Notice kind="info" text="The owner gets a notification and the entry goes in their logbook once they accept it." /> : null}
      <Label>Type of work (choose all that apply)</Label>
      <Choice options={LOG_TYPES} value={picked} onChange={setPicked} multi />
      <Field label="Date" value={f.date} onChangeText={set('date')} placeholder="DD-MM-YYYY" />
      <Field label="Odometer (km)" value={f.odometer} onChangeText={set('odometer')} keyboardType="number-pad" />
      <Field label="Cost ($, optional)" value={f.cost} onChangeText={set('cost')} keyboardType="decimal-pad" />
      {!biz ? <Field label="Done by (optional)" value={f.provider} onChangeText={set('provider')} placeholder="The business, or yourself" /> : null}
      <Field label="Notes" value={f.notes} onChangeText={set('notes')} multiline />
      <Button title={photos.length ? `${photos.length} photo${photos.length === 1 ? '' : 's'} added. Add more` : 'Add receipt photos (optional)'} kind="outline" icon="camera-outline" onPress={addPhoto} />
      {photos.length ? <P muted>Up to 5 photos. They stay private to you{biz ? ' and the owner' : ''}.</P> : null}
      {error ? <Notice text={error} /> : null}
      <Button title={biz ? 'Send to the owner' : 'Save entry'} onPress={save} busy={busy} />
    </Screen>
  );
}
