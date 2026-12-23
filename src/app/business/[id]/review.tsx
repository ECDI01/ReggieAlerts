import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { ConfirmEmail } from '../../../components/ConfirmEmail';
import { StarPicker } from '../../../components/Stars';
import { Btn, Field, FormError, Note, Screen } from '../../../components/ui';
import { api, errorText } from '../../../lib/api';
import { C, F } from '../../../lib/theme';
import type { Biz } from '../../../lib/types';
import { useLoad } from '../../../lib/useLoad';

export default function Review() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: b } = useLoad(() => api.get<Biz>(`directory/${id}`), [id]);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (b?.my_review) {
      setRating(b.my_review.rating);
      setBody(b.my_review.body);
    }
  }, [b]);

  const save = async () => {
    if (!rating) return setErr('Tap the stars to give a rating.');
    setBusy('save');
    setErr('');
    try {
      await api.post(`directory/${id}/review`, { rating, body: body.trim() });
      router.back();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };

  const remove = () =>
    Alert.alert('Delete your review?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy('delete');
          try {
            await api.post(`directory/${id}/review`, { action: 'delete' });
            router.back();
          } catch (e) {
            setErr(errorText(e));
          } finally {
            setBusy('');
          }
        },
      },
    ]);

  return (
    <Screen title={b?.my_review ? 'Edit your review' : 'Write a review'} back footer={<Btn label="Post review" busy={busy === 'save'} onPress={save} />}>
      <ConfirmEmail />
      {b ? <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>{b.name}</Text> : null}
      <StarPicker value={rating} onChange={setRating} />
      <Field label="Your review" value={body} onChangeText={setBody} multiline maxLength={2000} placeholder="What did they do? Would you go back?" optional />
      <Note>Reviews show your username. Keep it honest and about your own experience. Our community guidelines apply.</Note>
      <FormError message={err} />
      {b?.my_review ? <Btn kind="ghost" icon="trash-2" label="Delete my review" busy={busy === 'delete'} onPress={remove} /> : null}
    </Screen>
  );
}
