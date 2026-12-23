import { router } from 'expo-router';
import React, { useState } from 'react';
import { FormError, Screen } from '../../components/ui';
import { VehicleForm, VehicleValues } from '../../components/VehicleForm';
import { api, errorText, Upload } from '../../lib/api';
import { useSession } from '../../lib/session';
import type { Vehicle } from '../../lib/types';

export default function NewVehicle() {
  const { config, refreshMe } = useSession();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const save = async (f: VehicleValues) => {
    if (f.rego.replace(/\s/g, '').length < 2) return setErr('Please type the number plate.');
    if (!f.make.trim() || !f.colour) return setErr('Please add at least the make and colour.');
    setErr('');
    setBusy(true);
    try {
      const files: [string, Upload][] = [];
      if (f.photo) files.push(['photo', f.photo]);
      if (f.document) files.push(['document', f.document]);
      const r = await api.form<{ vehicle: Vehicle }>(
        'vehicles',
        { rego: f.rego, state: f.state, make: f.make.trim(), model: f.model.trim(), year: f.year, colour: f.colour, features: f.features },
        files,
      );
      await refreshMe();
      router.replace({ pathname: '/vehicle/[id]', params: { id: String(r.vehicle.id), added: '1' } });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Add a car" back>
      <FormError message={err} />
      <VehicleForm states={config?.states} onSubmit={save} busy={busy} submitLabel="Add to my garage" />
      <FormError message={err} />
    </Screen>
  );
}
