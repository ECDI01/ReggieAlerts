import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Chips, DateField, Field, FormError, Screen } from '../../components/ui';
import { api, errorText, type Upload } from '../../lib/api';
import { pickPhotoOrPdf } from '../../lib/files';
import { money, today } from '../../lib/owner';
import { C, S } from '../../lib/theme';

const KINDS = [
  { value: 'electricity', label: 'Electricity' },
  { value: 'internet', label: 'Internet' },
  { value: 'phone', label: 'Phone' },
];

/** Actual-cost home office: the business share of one bill. */
export default function BillForm() {
  const [kind, setKind] = useState('electricity');
  const [date, setDate] = useState(today());
  const [total, setTotal] = useState('');
  const [pct, setPct] = useState('');
  const [period, setPeriod] = useState('');
  const [supplier, setSupplier] = useState('');
  const [file, setFile] = useState<Upload | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const share = (parseFloat(total) || 0) * (parseFloat(pct) || 0) / 100;

  const save = async () => {
    setErr('');
    if (!file) return setErr('Attach a copy of the bill. It is needed for your records.');
    setBusy(true);
    try {
      const r = await api.form<{ message: string }>('biz/homeoffice/bill', { kind, date, total, pct, period, supplier }, [['invoice', file]]);
      Alert.alert('Claimed', r.message);
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title="Add a bill" footer={<Btn icon="check" label="Claim this bill" busy={busy} onPress={save} />}>
      <Chips label="Bill for" options={KINDS} value={[kind]} onChange={(v) => v[0] && setKind(v[0])} />
      <DateField label="Bill date" value={date} onChange={setDate} />
      <Field label="Bill total ($)" value={total} onChangeText={setTotal} keyboardType="decimal-pad" placeholder="0.00" />
      <Field label="Business use %" value={pct} onChangeText={setPct} keyboardType="decimal-pad" hint="From your 4-week diary." />
      {share > 0 ? <Text style={{ fontWeight: '900', color: C.text }}>Claim: {money(Math.round(share * 100) / 100)}</Text> : null}
      <Field label="Period covered" optional value={period} onChangeText={setPeriod} placeholder="e.g. Oct–Dec 2026" maxLength={60} />
      <Field label="Supplier" optional value={supplier} onChangeText={setSupplier} placeholder="e.g. Ergon" maxLength={120} />
      <View style={{ gap: S.sm }}>
        {file ? <Text style={{ color: C.text }} numberOfLines={1}>Attached: {file.name}</Text> : null}
        <Btn kind="line" icon="paperclip" label={file ? 'Replace bill copy' : 'Attach photo or PDF of the bill'} onPress={async () => { const f = await pickPhotoOrPdf(); if (f) setFile(f); }} />
      </View>
      <FormError message={err} />
    </Screen>
  );
}
