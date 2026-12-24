import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, View } from 'react-native';
import { Btn, Field, FormError, Loading, Note, Screen, Section, Select, Toggle } from '../../../components/ui';
import { api, errorText, type Upload } from '../../../lib/api';
import { pickPhotos } from '../../../lib/files';
import { C, S } from '../../../lib/theme';

const CATS = [
  { value: 'news', label: 'Club news' },
  { value: 'events', label: 'Events' },
  { value: 'builds', label: 'Builds' },
  { value: 'tips', label: 'Tips & how-to' },
  { value: 'shows', label: 'Shows & detailing' },
  { value: 'roads', label: 'Roads & rides' },
];

/** Blog HTML → plain text for editing: paragraphs become blank lines, headings start with "## ". */
function toText(html: string) {
  return html
    .replace(/<h[2-4][^>]*>/gi, '## ')
    .replace(/<\/h[2-4]>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Plain text → simple blog HTML. */
function toHtml(text: string) {
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith('## ')) return `<h2>${esc(block.slice(3))}</h2>`;
      const lines = block.split('\n');
      if (lines.every((l) => l.startsWith('- '))) return `<ul>${lines.map((l) => `<li>${esc(l.slice(2))}</li>`).join('')}</ul>`;
      return `<p>${lines.map(esc).join('<br>')}</p>`;
    })
    .join('\n');
}

export default function GmPost() {
  const { gid, id } = useLocalSearchParams<{ gid: string; id?: string }>();
  const [ready, setReady] = useState(!id);
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState('news');
  const [body, setBody] = useState('');
  const [comments, setComments] = useState(true);
  const [ads, setAds] = useState(true);
  const [cover, setCover] = useState<Upload | null>(null);
  const [oldCover, setOldCover] = useState('');
  const [original, setOriginal] = useState('');
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .get<any>(`groups/manage/${gid}/blog/${id}`)
      .then((p) => {
        setTitle(p.title ?? '');
        setCat(p.catkey || 'news');
        const html = String(p.content ?? '');
        setOriginal(html);
        // Pictures, tables and quotes inside a post can't be edited here without losing them.
        setLocked(/<(img|figure|table|blockquote|iframe|video)\b/i.test(html));
        setBody(toText(html));
        if (p.allow_comments !== undefined) setComments(!!p.allow_comments && p.allow_comments !== '0');
        if (p.ads !== undefined) setAds(!!p.ads && p.ads !== '0');
        setOldCover(p.cover || '');
        setReady(true);
      })
      .catch((e) => {
        setErr(errorText(e));
        setReady(true);
      });
  }, [gid, id]);

  const save = async (status: 'publish' | 'draft') => {
    setErr('');
    if (!title.trim()) return setErr('Please give your post a title.');
    setBusy(status);
    try {
      const r = await api.form<{ message: string; removed?: string[] | string }>(`groups/manage/${gid}/blog`, { id: id ? Number(id) : 0, title, cat, content: locked ? original : toHtml(body), status, allow_comments: comments ? 1 : 0, ads: ads ? 1 : 0 }, cover ? [['cover', cover]] : []);
      const removed = Array.isArray(r.removed) ? r.removed.length : r.removed ? 1 : 0;
      Alert.alert('Saved', r.message + (removed ? ' Links and ad code were taken out of the text.' : ''), [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy('');
    }
  };
  const remove = () =>
    Alert.alert('Delete this post?', 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`groups/manage/${gid}/blog/${id}`);
            router.back();
          } catch (e) {
            Alert.alert('Sorry', errorText(e));
          }
        },
      },
    ]);
  const pick = async () => {
    const files = await pickPhotos(1);
    if (files.length) setCover(files[0]);
  };

  if (!ready) return <Screen back title="Blog post"><Loading /></Screen>;
  return (
    <Screen
      back
      title={id ? 'Edit post' : 'New post'}
      footer={
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Btn label={id ? 'Save' : 'Publish'} icon="check" busy={busy === 'publish'} onPress={() => save('publish')} style={{ flex: 2 }} />
          <Btn label="Save draft" kind="line" busy={busy === 'draft'} onPress={() => save('draft')} style={{ flex: 1 }} />
        </View>
      }>
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={140} />
      <Select label="Category" value={cat} options={CATS} onChange={setCat} />
      <Section title="Cover picture">
        {cover || oldCover ? <Image source={{ uri: cover ? cover.uri : oldCover }} style={{ width: '100%', aspectRatio: 16 / 10, backgroundColor: C.hover }} /> : null}
        <Btn kind="line" icon="image" label={cover || oldCover ? 'Change cover' : 'Add a cover picture'} onPress={pick} />
      </Section>
      {locked ? <Note title="Text can't be changed here">This post has pictures or special formatting inside it. You can change the title, category, cover and settings here; edit the text on the website so nothing is lost.</Note> : null}
      <Field label="Your post" value={body} onChangeText={setBody} editable={!locked} multiline style={{ minHeight: 280, textAlignVertical: 'top' }} hint="Leave a blank line between paragraphs. Start a line with ## for a heading, or - for a list." />
      <Toggle label="Allow comments" value={comments} onChange={setComments} />
      <Toggle label="Show your group's ads and recommended products on this post" value={ads} onChange={setAds} />
      <FormError message={err} />
      <Note>Links and ad code can't go in the text. Ads and product links only appear in the spots Reggie sets aside.</Note>
      {id ? <Btn kind="ghost" icon="trash-2" label="Delete post" onPress={remove} /> : null}
    </Screen>
  );
}
