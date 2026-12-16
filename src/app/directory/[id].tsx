import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { Stars } from '../../components/Stars';
import { Badge, Button, Card, Choice, Field, H2, Loading, Notice, P, Row, Screen } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { niceDate } from '../../lib/helpers';
import { useLoad } from '../../lib/useLoad';
import { colors, radius, space } from '../../lib/theme';

export default function Business() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { signedIn, user, me } = useAuth();
  const { data: b, setData, loading, error, reload, refresh, refreshing } = useLoad(() => api.get(`directory/${id}`), [id]);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [mode, setMode] = useState<'' | 'review' | 'enquiry'>('');
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [enq, setEnq] = useState({ kind: 'quote', name: '', email: '', phone: '', vehicle: '', service: '', preferred: '', message: '' });
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (error || !b) return <Screen><Notice text={error ?? 'Not found'} onRetry={reload} /></Screen>;
  const reviews: any[] = b.reviews ?? [];
  const avg = Number(b.rating || 0);

  const toggleSave = async () => {
    if (!signedIn) return router.push('/sign-in');
    try {
      const r = await api.post(`directory/${id}/save`);
      setData({ ...b, saved: !!r?.saved });
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    }
  };

  const sendReview = async (del = false) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post(`directory/${id}/review`, del ? { action: 'delete' } : { rating, body });
      setMsg({ kind: 'ok', text: r?.message ?? (del ? 'Your review was removed.' : 'Thanks for your review.') });
      setMode('');
      reload();
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const openEnquiry = () => {
    const firstCar = (me?.vehicles ?? [])[0];
    setEnq((p) => ({
      ...p,
      name: p.name || String(user?.first_name ?? ''),
      email: p.email || String(user?.email ?? ''),
      phone: p.phone || String(user?.phone ?? ''),
      vehicle: p.vehicle || (firstCar ? [firstCar.year, firstCar.make, firstCar.model].filter(Boolean).join(' ') : ''),
      kind: b.quotes ? 'quote' : 'message',
    }));
    setMode('enquiry');
  };

  const sendEnquiry = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post(`directory/${id}/enquiry`, enq);
      setMsg({ kind: 'ok', text: r?.message ?? 'Sent. The business will get back to you.' });
      setMode('');
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const reportReview = async (rid: any) => {
    try {
      await api.post(`directory/reviews/${rid}/report`, { reason: 'Reported from the app' });
      setMsg({ kind: 'ok', text: 'Thanks. Our team will take a look.' });
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    }
  };

  const hours: string[] = Array.isArray(b.hours) ? b.hours : [];
  const services: string[] = Array.isArray(b.services) ? b.services : b.services ? String(b.services).split(/\n|,/) : [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen
        options={{
          title: String(b.name),
          headerRight: () => (
            <Pressable onPress={toggleSave} hitSlop={12}>
              <Ionicons name={b.saved ? 'heart' : 'heart-outline'} size={22} color={colors.white} />
            </Pressable>
          ),
        }}
      />
      {msg ? <Notice kind={msg.kind} text={msg.text} /> : null}
      <Card>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          {b.logo ? <Image source={{ uri: b.logo }} style={{ width: 56, height: 56, borderRadius: radius.md }} /> : null}
          <View style={{ flex: 1 }}>
            <H2>{String(b.name)}</H2>
            <P muted>{[b.cat_label, b.suburb].filter(Boolean).join(' · ')}</P>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
          {b.claimed ? <Badge text="Claimed by owner" kind="ok" /> : null}
          {b.demo ? <Badge text="Example" kind="warn" /> : null}
        </View>
        {avg > 0 ? (
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 6 }}>
            <Stars rating={avg} size={16} />
            <P muted>{avg.toFixed(1)} · {b.rating_count} review{b.rating_count === 1 ? '' : 's'}</P>
          </View>
        ) : null}
        {b.about ? <P style={{ marginTop: space.md }}>{b.about}</P> : null}
        {services.length ? <P muted style={{ marginTop: space.sm }}>{services.map((x) => x.trim()).filter(Boolean).join(' · ')}</P> : null}
      </Card>

      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: space.md }}>
        {b.phone ? <Row icon="call-outline" title={String(b.phone)} sub="Call" onPress={() => Linking.openURL(`tel:${String(b.phone).replace(/\s+/g, '')}`)} /> : null}
        {b.website ? <Row icon="globe-outline" title={String(b.website).replace(/^https?:\/\//, '')} sub="Website" onPress={() => Linking.openURL(String(b.website))} /> : null}
        {b.address || b.suburb ? (
          <Row
            icon="location-outline"
            title={[b.address, b.suburb, b.postcode].filter(Boolean).join(', ')}
            sub="Open in maps"
            onPress={() => Linking.openURL(`geo:0,0?q=${encodeURIComponent([b.name, b.address, b.suburb, b.state].filter(Boolean).join(', '))}`)}
          />
        ) : null}
        {hours.length ? <Row icon="time-outline" title={hours.join('\n')} /> : null}
        {!b.contactable ? <Row icon="information-circle-outline" title="This business hasn't claimed its listing yet" sub="Call them directly for now." /> : null}
      </View>

      {b.contactable && !b.owner ? (
        mode === 'enquiry' ? (
          <Card>
            <H2>{enq.kind === 'quote' ? 'Ask for a quote' : 'Send a message'}</H2>
            {b.quotes ? <Choice options={[{ value: 'quote', label: 'Quote' }, { value: 'message', label: 'Message' }]} value={enq.kind} onChange={(v: string) => setEnq({ ...enq, kind: v })} /> : null}
            <Field label="Name for the business (a nickname is fine)" value={enq.name} onChangeText={(t) => setEnq({ ...enq, name: t })} />
            <Field label="Email" value={enq.email} onChangeText={(t) => setEnq({ ...enq, email: t })} keyboardType="email-address" autoCapitalize="none" />
            <Field label="Phone (optional)" value={enq.phone} onChangeText={(t) => setEnq({ ...enq, phone: t })} keyboardType="phone-pad" />
            {enq.kind === 'quote' ? (
              <>
                <Field label="Vehicle" value={enq.vehicle} onChangeText={(t) => setEnq({ ...enq, vehicle: t })} />
                <Field label="Service" value={enq.service} onChangeText={(t) => setEnq({ ...enq, service: t })} placeholder="e.g. Logbook service, 4 tyres" />
                <Field label="When suits? (optional)" value={enq.preferred} onChangeText={(t) => setEnq({ ...enq, preferred: t })} />
              </>
            ) : null}
            <Field label="Message" value={enq.message} onChangeText={(t) => setEnq({ ...enq, message: t })} multiline />
            <Button title="Send" onPress={sendEnquiry} busy={busy} disabled={!enq.message || !enq.name || !enq.email} />
            <Button title="Cancel" kind="plain" onPress={() => setMode('')} />
          </Card>
        ) : (
          <Button title={b.quotes ? 'Ask for a quote' : 'Send a message'} icon="chatbox-ellipses-outline" onPress={openEnquiry} />
        )
      ) : null}

      <H2 style={{ marginTop: space.lg }}>Reviews</H2>
      {reviews.length === 0 ? <P muted>No reviews yet.</P> : null}
      {reviews.map((r) => (
        <Card key={String(r.id)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Stars rating={Number(r.rating || 0)} />
            <P muted style={{ fontSize: 12 }}>{niceDate(r.date)}{r.edited ? ' (edited)' : ''}</P>
          </View>
          <P style={{ marginTop: 6 }}>{r.body}</P>
          <P muted style={{ fontSize: 13, marginTop: 4 }}>{r.name}</P>
          {!r.mine ? <Button title="Report" kind="plain" onPress={() => reportReview(r.id)} /> : null}
        </Card>
      ))}

      {b.can_review && !b.owner ? (
        !signedIn ? (
          <Button title="Sign in to write a review" kind="outline" onPress={() => router.push('/sign-in')} />
        ) : mode === 'review' ? (
          <Card>
            <H2>{b.my_review ? 'Update your review' : 'Write a review'}</H2>
            <View style={{ flexDirection: 'row', gap: 8, marginVertical: space.sm }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Pressable key={i} onPress={() => setRating(i)} hitSlop={6}>
                  <Ionicons name={rating >= i ? 'star' : 'star-outline'} size={32} color={colors.magenta} />
                </Pressable>
              ))}
            </View>
            <Field value={body} onChangeText={setBody} multiline placeholder="How did they go?" />
            <Button title="Post review" onPress={() => sendReview(false)} busy={busy} disabled={!body} />
            {b.my_review ? <Button title="Delete my review" kind="plain" onPress={() => sendReview(true)} /> : null}
          </Card>
        ) : (
          <Button
            title={b.my_review ? 'Edit your review' : 'Write a review'}
            kind="outline"
            icon="star-outline"
            onPress={() => {
              if (b.my_review) {
                setRating(Number(b.my_review.rating || 5));
                setBody(String(b.my_review.body || ''));
              }
              setMode('review');
            }}
          />
        )
      ) : null}

      {b.claimable ? (
        <Card style={{ marginTop: space.lg }}>
          <H2>Is this your business?</H2>
          <P muted style={{ marginBottom: space.sm }}>Claim it to update your details, reply to customers and add to their logbooks.</P>
          <Button title="Claim this business" kind="dark" onPress={() => (signedIn ? router.push({ pathname: '/business/claim', params: { id: String(id) } }) : router.push('/sign-in'))} />
        </Card>
      ) : null}
    </Screen>
  );
}
