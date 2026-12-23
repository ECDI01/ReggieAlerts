import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Btn, Field, FormError, Note, Screen, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useLoad } from '../../lib/useLoad';

export default function NewPost() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: g } = useLoad<{ name: string; cats: { key: string; label: string }[] }>(() => api.get(`groups/g/${slug}`), [slug]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [cat, setCat] = useState('general');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async () => {
    if (!body.trim() && !title.trim()) return setErr('Please write something first.');
    setBusy(true);
    setErr('');
    try {
      const r = await api.post<{ id: number; removed: string }>(`groups/g/${slug}/topics`, { title, body, cat });
      if (r.removed) Alert.alert('Posted', r.removed);
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title={g ? g.name : 'New post'} footer={<Btn icon="send" label="Post" busy={busy} onPress={send} />}>
      {g?.cats?.length ? <Select label="Topic" value={cat} options={g.cats.map((c) => ({ value: c.key, label: c.label }))} onChange={setCat} /> : null}
      <Field label="Heading" optional value={title} onChangeText={setTitle} maxLength={140} placeholder="e.g. Sunday cruise to the Tablelands" />
      <Field label="Your post" value={body} onChangeText={setBody} multiline style={{ minHeight: 160, textAlignVertical: 'top' }} placeholder="What's happening?" />
      <FormError message={err} />
      <Note>Links and ads aren't allowed in posts and are taken out automatically. Never post someone's rego, real name or address.</Note>
    </Screen>
  );
}
