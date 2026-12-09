import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Switch, Text, View } from 'react-native';
import { Button, Choice, Field, Label, Notice, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { STATES_FALLBACK, toOptions } from '../../lib/helpers';
import { colors, radius, space } from '../../lib/theme';

/** Add a car, or edit one when opened with ?id= */
export default function VehicleForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { config, me, refreshMe } = useAuth();
  const states = toOptions(config?.states?.length ? config.states : STATES_FALLBACK);
  const v = id ? (me?.vehicles ?? []).find((x: any) => String(x.id) === String(id)) : null;
  const [f, setF] = useState<Record<string, string>>({
    rego: v?.rego ?? '',
    state: v?.state ?? String(states[0]?.value ?? 'QLD'),
    make: v?.make ?? '',
    model: v?.model ?? '',
    year: v?.year ? String(v.year) : '',
    colour: v?.colour ?? '',
    features: Array.isArray(v?.features) ? v.features.join(', ') : '',
  });
  const [showName, setShowName] = useState<boolean>(!!v?.show_name);
  const [showPhone, setShowPhone] = useState<boolean>(!!v?.show_phone);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string) => (val: string) => setF((p) => ({ ...p, [k]: val }));

  const choosePhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!r.canceled && r.assets?.[0]) setPhoto(r.assets[0]);
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const fields: Record<string, any> = {
        make: f.make,
        model: f.model,
        year: f.year,
        colour: f.colour,
        features: f.features,
        show_name: showName ? 1 : 0,
        show_phone: showPhone ? 1 : 0,
      };
      if (!id) {
        fields.rego = f.rego.replace(/\s+/g, '').toUpperCase();
        fields.state = f.state;
      }
      const files: [string, any][] = photo ? [['photo', { uri: photo.uri, name: photo.fileName ?? 'car.jpg', type: photo.mimeType ?? 'image/jpeg' }]] : [];
      const r = await api.form(id ? `vehicles/${id}` : 'vehicles', fields, files);
      await refreshMe();
      if (r?.message && !id) Alert.alert('Car added', String(r.message));
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    Alert.alert('Remove this car?', 'Its logbook, reminders and fuel records will be removed too. This cannot be undone.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`vehicles/${id}`);
            await refreshMe();
            router.dismissAll();
          } catch (e) {
            setError(errorText(e));
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Edit car' : 'Add a car' }} />
      {!id ? (
        <>
          <Field label="Number plate" value={f.rego} onChangeText={(t) => set('rego')(t.toUpperCase())} autoCapitalize="characters" autoCorrect={false} />
          <Label>State</Label>
          <Choice options={states} value={f.state} onChange={set('state')} />
        </>
      ) : null}
      <Field label="Make" value={f.make} onChangeText={set('make')} placeholder="e.g. Toyota" />
      <Field label="Model" value={f.model} onChangeText={set('model')} placeholder="e.g. Hilux" />
      <Field label="Year" value={f.year} onChangeText={set('year')} keyboardType="number-pad" maxLength={4} />
      <Field label="Colour" value={f.colour} onChangeText={set('colour')} />
      <Field label="Features people can spot (optional)" value={f.features} onChangeText={set('features')} placeholder="e.g. Roof racks, canopy, dent on rear door" hint="Separate with commas." />
      {photo || v?.photo ? (
        <Image source={{ uri: photo?.uri ?? v?.photo }} style={{ width: '100%', height: 180, borderRadius: radius.md, marginBottom: space.sm }} />
      ) : null}
      <Button title={photo || v?.photo ? 'Change photo' : 'Add a photo (optional)'} kind="outline" icon="camera-outline" onPress={choosePhoto} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm }}>
        <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>Show my first name to people who search this plate</Text>
        <Switch value={showName} onValueChange={setShowName} trackColor={{ true: colors.magenta }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm, marginBottom: space.md }}>
        <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>Show my phone number</Text>
        <Switch value={showPhone} onValueChange={setShowPhone} trackColor={{ true: colors.magenta }} />
      </View>
      {error ? <Notice text={error} /> : null}
      <Button title={id ? 'Save changes' : 'Add car'} onPress={save} busy={busy} disabled={!id && (!f.rego || !f.make || !f.colour)} />
      {id ? <Button title="Remove this car" kind="plain" onPress={remove} /> : null}
    </Screen>
  );
}
