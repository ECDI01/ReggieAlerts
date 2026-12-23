import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Btn, Card, Chips, FormError, H1, Icon, P, Screen, Section } from '../../components/ui';
import { cleanPlate } from '../../lib/format';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';

const STATES = ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT'];

export default function Find() {
  const { config, me } = useSession();
  const [rego, setRego] = useState('');
  const [state, setState] = useState(me?.vehicles?.[0]?.state || 'QLD');
  const [err, setErr] = useState('');
  const states = config?.states?.length ? config.states : STATES;

  const look = () => {
    const r = rego.replace(/\s+/g, '');
    if (r.length < 2) return setErr('Type the number plate (at least 2 letters or numbers).');
    setErr('');
    router.push({ pathname: '/lookup', params: { rego: r, state } });
  };

  return (
    <Screen title="Find a car's owner">
      <View style={{ gap: 6 }}>
        <H1>Need to reach a car's owner?</H1>
        <P sub>Type the plate and send them a message. Their details stay private, and so do yours.</P>
      </View>

      <Card style={{ gap: S.lg }}>
        <Text style={s.label}>Number plate</Text>
        <View style={s.plateWrap}>
          <TextInput
            value={rego}
            onChangeText={(t) => setRego(cleanPlate(t))}
            placeholder="ABC123"
            placeholderTextColor="#C4C4C4"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={look}
            accessibilityLabel="Number plate"
            style={s.plate}
            maxLength={10}
          />
          <Text style={s.plateState}>{state}</Text>
        </View>
        <Chips label="State" options={states} value={[state]} onChange={(v) => setState(v[0] ?? state)} />
        <FormError message={err} />
        <Btn label="Look up plate" icon="search" onPress={look} />
      </Card>

      <Section title="How it works">
        <View style={{ gap: 0 }}>
          {[
            ['search', 'Look up the plate', 'We check if the owner is on Reggie Alerts.'],
            ['message-square', 'Send a message', 'Pick what happened (lights left on, a flat tyre, damage…) and add a note.'],
            ['bell', 'The owner is told', 'They get a notification straight away. Nobody sees anyone\'s name, phone or address.'],
          ].map(([icon, t, b], i) => (
            <View key={i} style={s.step}>
              <View style={s.stepIcon}>
                <Icon name={icon as any} color={C.white} size={18} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontWeight: '800', fontSize: F.body, color: C.text }}>{t}</Text>
                <Text style={{ fontSize: F.small, color: C.sub, lineHeight: 18 }}>{b}</Text>
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Pressable accessibilityRole="button" accessibilityLabel="Cars for sale" onPress={() => router.push('/sales')} style={({ pressed }) => [s.sale, pressed && { backgroundColor: C.hover }]}>
        <View style={s.saleIcon}>
          <Icon name="tag" color={C.white} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>Cars for sale</Text>
          <Text style={{ fontSize: F.small, color: C.sub }}>Private sellers, many with their full service history.</Text>
        </View>
        <Icon name="chevron-right" color={C.faint} />
      </Pressable>

      <Pressable accessibilityRole="button" accessibilityLabel="Car events and clubs" onPress={() => router.navigate('/events')} style={({ pressed }) => [s.sale, pressed && { backgroundColor: C.hover }]}>
        <View style={s.saleIcon}>
          <Icon name="calendar" color={C.white} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontWeight: '900', fontSize: F.large, color: C.text }}>Events & clubs</Text>
          <Text style={{ fontSize: F.small, color: C.sub }}>Car meets, shows, runs and track days near you.</Text>
        </View>
        <Icon name="chevron-right" color={C.faint} />
      </Pressable>

      {!me ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/register')} style={({ pressed }) => [s.promo, pressed && { opacity: 0.9 }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: C.white, fontWeight: '900', fontSize: F.large }}>Add your own car</Text>
            <Text style={{ color: '#CFCFCF', fontSize: F.small, lineHeight: 18 }}>Free for up to {config?.membership?.free_vehicles ?? 2} cars. Get messaged if someone spots a problem.</Text>
          </View>
          <Icon name="arrow-right" color={C.white} />
        </Pressable>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  label: { fontSize: F.small, fontWeight: '800', color: C.text, marginBottom: -8 },
  plateWrap: { alignItems: 'center', gap: 4 },
  plate: {
    alignSelf: 'stretch',
    backgroundColor: C.white,
    borderWidth: 3,
    borderColor: C.black,
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 4,
    color: C.black,
    paddingVertical: 10,
  },
  plateState: { fontSize: 13, fontWeight: '900', letterSpacing: 2, color: C.text },
  step: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start', backgroundColor: C.white, padding: S.md, borderBottomWidth: 1, borderBottomColor: C.line },
  stepIcon: { width: 34, height: 34, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  sale: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md },
  saleIcon: { width: 40, height: 40, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  promo: { backgroundColor: C.black, padding: S.lg, flexDirection: 'row', alignItems: 'center', gap: S.md },
});
