import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Btn, Chips, DateField, Field, FormError, Loading, Note, Screen, Select } from '../../components/ui';
import { api, errorText, type Upload } from '../../lib/api';
import { openPrivateFile, pickPhotoOrPdf } from '../../lib/files';
import { money, today, type Ledger, type LedgerEntry } from '../../lib/owner';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'repayment', label: 'Repaid to you' },
];

export default function LedgerEntryForm() {
  const { fy, id } = useLocalSearchParams<{ fy?: string; id?: string }>();
  const led = useLoad<Ledger>(() => api.get('biz/ledger', fy ? { fy } : undefined), [fy]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const [receipt, setReceipt] = useState<Upload | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const entry: LedgerEntry | undefined = id ? led.data?.entries.find((e) => String(e.id) === String(id)) : undefined;

  useEffect(() => {
    if (!led.data || f) return;
    const e = entry;
    setF({
      type: e?.type ?? 'expense',
      date: e?.date ?? today(),
      description: e?.description ?? '',
      category: e?.category ?? '',
      amount: e ? e.amount.toFixed(2) : '',
      gst: e && e.gst ? e.gst.toFixed(2) : '',
      paid_by: e?.paid_by ?? 'business',
      account: e?.account ?? '',
      counterparty: e?.counterparty ?? '',
      reference: e?.reference ?? '',
      notes: e?.notes ?? '',
    });
  }, [led.data, entry, f]);

  const title = id ? 'Entry' : 'Add entry';
  if (!led.data || !f) return <Screen back title={title}><Loading /></Screen>;
  if (id && !entry) return <Screen back title={title}><Note kind="warn">That entry was not found. It may have been deleted.</Note></Screen>;
  const set = (k: string) => (v: string) => setF({ ...f, [k]: v });
  const cats = f.type === 'income' ? led.data.categories.income : led.data.categories.expense;

  if (entry?.claim) {
    return (
      <Screen back title="Home office claim">
        <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>{entry.description}</Text>
        <Text style={{ fontSize: 28, fontWeight: '900', color: C.red }}>{money(entry.amount)}</Text>
        <Note title="Can't be edited">Home office claims always match your timesheet or bill. To change one, delete it here and claim again from Home office.</Note>
        {entry.receipt ? <Btn kind="line" icon="paperclip" label={`Open ${entry.receipt.name}`} onPress={() => openPrivateFile(`biz/ledger/${entry.id}/receipt`, entry.receipt!.name, 'application/octet-stream').catch((e) => Alert.alert('Sorry', errorText(e)))} /> : null}
        <DeleteBtn id={entry.id} />
      </Screen>
    );
  }

  const save = async () => {
    setErr('');
    setBusy(true);
    try {
      const body: Record<string, string> = { ...f, ...(id ? { id: String(id) } : {}) };
      await api.form('biz/ledger', body, receipt ? [['receipt', receipt]] : []);
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const pick = async () => {
    const r = await pickPhotoOrPdf();
    if (r) setReceipt(r);
  };

  return (
    <Screen back title={title} footer={<Btn icon="check" label={id ? 'Save changes' : 'Save'} busy={busy} onPress={save} />}>
      <Chips label="What is it?" options={TYPES} value={[f.type]} onChange={(v) => v[0] && setF({ ...f, type: v[0], category: '' })} />
      <DateField label="Date" value={f.date} onChange={set('date')} />
      <Field label="Description" value={f.description} onChangeText={set('description')} placeholder={f.type === 'income' ? 'e.g. Stripe payout' : 'e.g. Web hosting for December'} maxLength={160} />
      {f.type !== 'repayment' ? <Select label="Category" value={f.category} options={cats} onChange={set('category')} /> : null}
      <Field label="Amount (including any GST)" value={f.amount} onChangeText={set('amount')} keyboardType="decimal-pad" placeholder="0.00" />
      {f.type !== 'repayment' ? <Field label="GST included" optional value={f.gst} onChangeText={set('gst')} keyboardType="decimal-pad" placeholder="0.00" hint="Only if the receipt shows GST. Reggie is not registered for GST, so this is just for your records." /> : null}
      {f.type === 'expense' ? (
        <Chips
          label="Who paid?"
          options={[
            { value: 'business', label: 'The company' },
            { value: 'personal', label: 'Me, with my own money' },
          ]}
          value={[f.paid_by]}
          onChange={(v) => v[0] && set('paid_by')(v[0])}
        />
      ) : null}
      <Select label="Account" optional value={f.account} options={led.data.accounts} onChange={set('account')} />
      <Field label={f.type === 'income' ? 'Customer' : 'Supplier'} optional value={f.counterparty} onChangeText={set('counterparty')} maxLength={120} />
      <Field label="Reference / invoice number" optional value={f.reference} onChangeText={set('reference')} maxLength={80} />
      <Field label="Notes" optional value={f.notes} onChangeText={set('notes')} multiline style={{ minHeight: 80, textAlignVertical: 'top' }} />
      <View style={{ gap: S.sm }}>
        <Text style={{ fontWeight: '800', color: C.text }}>Receipt</Text>
        {receipt ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
            {receipt.type?.startsWith('image') ? <Image source={{ uri: receipt.uri }} style={{ width: 64, height: 64, backgroundColor: C.hover }} /> : null}
            <Text style={{ flex: 1, color: C.text }} numberOfLines={1}>{receipt.name}</Text>
            <Btn small kind="line" label="Remove" onPress={() => setReceipt(null)} />
          </View>
        ) : entry?.receipt ? (
          <Btn kind="line" icon="paperclip" label={`Open ${entry.receipt.name}`} onPress={() => openPrivateFile(`biz/ledger/${entry.id}/receipt`, entry.receipt!.name, 'application/octet-stream').catch((e) => Alert.alert('Sorry', errorText(e)))} />
        ) : null}
        <Btn kind="line" icon="camera" label={entry?.receipt || receipt ? 'Replace receipt' : 'Add photo or PDF of receipt'} onPress={pick} />
      </View>
      <FormError message={err} />
      {entry ? <DeleteBtn id={entry.id} /> : null}
    </Screen>
  );
}

function DeleteBtn({ id }: { id: number }) {
  const del = () =>
    Alert.alert('Delete this entry?', 'This also deletes its receipt. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`biz/ledger/${id}`);
            router.back();
          } catch (e) {
            Alert.alert('Sorry', errorText(e));
          }
        },
      },
    ]);
  return <Btn kind="ghost" icon="trash-2" label="Delete entry" onPress={del} />;
}
