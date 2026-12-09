import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Button, Choice, Field, Label, Notice, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { toOptions } from '../../lib/helpers';

const TEXT: [string, string, any?][] = [
  ['name', 'Business name'],
  ['phone', 'Phone', { keyboardType: 'phone-pad' }],
  ['email', 'Email', { keyboardType: 'email-address', autoCapitalize: 'none' }],
  ['website', 'Website', { autoCapitalize: 'none' }],
  ['address', 'Street address'],
  ['suburb', 'Suburb'],
  ['postcode', 'Postcode', { keyboardType: 'number-pad', maxLength: 4 }],
  ['areas', 'Areas you cover (optional)'],
  ['services', 'Services (one per line)', { multiline: true }],
  ['hours', 'Opening hours (one per line)', { multiline: true }],
  ['description', 'About your business', { multiline: true }],
];

/** Owner edits their listing (same fields as My business on the website). */
export default function EditBusiness() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, config, refreshMe } = useAuth();
  const b = (me?.my_biz?.items ?? []).find((x: any) => String(x.id) === String(id));
  const [f, setF] = useState<Record<string, string>>(() => {
    const src = b?.fields ?? {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(src)) out[k] = v === null || v === undefined ? '' : String(v);
    return out;
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const cats = toOptions(config?.directory?.categories);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post(`my-business/${id}`, f);
      await refreshMe();
      setMsg({ kind: 'ok', text: r?.message ?? 'Your listing has been updated.' });
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  if (!b) return <Screen><Notice text="Business not found." /></Screen>;
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Edit listing' }} />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      {TEXT.slice(0, 1).map(([k, label, props]) => (
        <Field key={k} label={label} value={f[k] ?? ''} onChangeText={(t) => setF((p) => ({ ...p, [k]: t }))} {...(props ?? {})} />
      ))}
      {cats.length ? (
        <>
          <Label>Category</Label>
          <Choice options={cats} value={f.category ?? ''} onChange={(v: string) => setF((p) => ({ ...p, category: v }))} />
        </>
      ) : null}
      {TEXT.slice(1).map(([k, label, props]) => (
        <Field key={k} label={label} value={f[k] ?? ''} onChangeText={(t) => setF((p) => ({ ...p, [k]: t }))} {...(props ?? {})} />
      ))}
      <Button title="Save changes" onPress={save} busy={busy} />
    </Screen>
  );
}
