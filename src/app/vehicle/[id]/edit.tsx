import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Btn, Empty, FormError, Plate, Screen } from '../../../components/ui';
import { VehicleForm, VehicleValues } from '../../../components/VehicleForm';
import { api, errorText } from '../../../lib/api';
import { useSession } from '../../../lib/session';

export default function EditVehicle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, refreshMe } = useSession();
  const v = me?.vehicles.find((x) => String(x.id) === id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!v)
    return (
      <Screen title="Edit car" back>
        <Empty title="Car not found" />
      </Screen>
    );

  const save = async (f: VehicleValues) => {
    if (!f.make.trim() || !f.colour) return setErr('Please add at least the make and colour.');
    setBusy(true);
    setErr('');
    try {
      await api.form(`vehicles/${v.id}`, { make: f.make.trim(), model: f.model.trim(), year: f.year, colour: f.colour, features: f.features.length ? f.features : '' }, f.photo ? [['photo', f.photo]] : []);
      await refreshMe();
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert(`Remove ${v.rego}?`, 'This removes the car from your garage, ends any stolen report and takes it off sale. People can no longer message you about it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`vehicles/${v.id}`);
            await refreshMe();
            router.dismissTo('/garage');
          } catch (e) {
            Alert.alert('Could not remove', errorText(e));
          }
        },
      },
    ]);

  return (
    <Screen title="Edit car" back>
      <Plate rego={v.rego} state={v.state} />
      <FormError message={err} />
      <VehicleForm v={v} onSubmit={save} busy={busy} submitLabel="Save changes" />
      <FormError message={err} />
      <View style={{ marginTop: 16 }}>
        <Btn kind="ghost" icon="trash-2" label="Remove this car" onPress={remove} />
      </View>
    </Screen>
  );
}
