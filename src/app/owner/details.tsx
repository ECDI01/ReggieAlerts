import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Btn, ErrorBox, Field, Loading, Note, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useLoad } from '../../lib/useLoad';

type Detail = { key: string; label: string; value: string };

export default function CompanyDetails() {
  const d = useLoad<{ fields: Detail[] }>(() => api.get('biz/details'), []);
  const [v, setV] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (d.data && !v) setV(Object.fromEntries(d.data.fields.map((x) => [x.key, x.value])));
  }, [d.data, v]);

  if (d.loading && !d.data) return <Screen back title="Company details"><Loading /></Screen>;
  if (d.error || !d.data || !v) return <Screen back title="Company details"><ErrorBox message={d.error || 'Could not load.'} onRetry={d.reload} /></Screen>;
  const save = async () => {
    setBusy(true);
    try {
      await api.post('biz/details', v);
      Alert.alert('Saved');
    } catch (e) {
      Alert.alert('Not saved', errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen back title="Company details" footer={<Btn icon="check" label="Save" busy={busy} onPress={save} />}>
      <Note>Names and numbers only. Never put bank account numbers, passwords or card numbers here.</Note>
      {d.data.fields.map((x) => (
        <Field key={x.key} label={x.label} optional value={v[x.key] ?? ''} onChangeText={(t) => setV({ ...v, [x.key]: t })} maxLength={200} autoCapitalize={x.key === 'stripe' ? 'none' : 'sentences'} />
      ))}
    </Screen>
  );
}
