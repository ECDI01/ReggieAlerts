import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Text, View } from 'react-native';
import { Badge, Button, Card, H2, Notice, P, Plate, PlateInput, Row, Screen, Select } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { callPolice, mapOn } from '../../lib/police';
import { STATES_FALLBACK, toOptions } from '../../lib/helpers';
import { colors, radius, space } from '../../lib/theme';

export default function FindOwner() {
  const { config, user } = useAuth();
  const states = toOptions(config?.states?.length ? config.states : STATES_FALLBACK);
  const [rego, setRego] = useState('');
  // Starts on QLD (or the website's default state if QLD isn't offered).
  const startState = states.some((o) => o.value === 'QLD') ? 'QLD' : String(config?.default_state ?? states[0]?.value ?? 'QLD');
  const [state, setState] = useState<string>(startState);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const search = async () => {
    const plate = rego.replace(/\s+/g, '').toUpperCase();
    if (!plate) return setError('Type a number plate first.');
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await api.get('search', { rego: plate, state });
      setResult({ ...r, _rego: plate, _state: state });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  // Exact matches only: same plate and the same state that was searched.
  const norm = (t: any) => String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const matches: any[] = (result?.vehicles ?? []).filter(
    (v: any) => norm(v.rego) === norm(result?._rego) && String(v.state).toUpperCase() === String(result?._state).toUpperCase(),
  );

  return (
    <Screen>
      <View style={{ backgroundColor: colors.charcoal, borderRadius: radius.lg, padding: space.xl, marginBottom: space.lg, overflow: 'hidden' }}>
        <Text style={{ color: colors.white, fontSize: 24, fontWeight: '800', }}>
          {user?.first_name ? `Hi ${user.first_name}.` : 'Need to reach a car owner?'}
        </Text>
        <Text style={{ color: '#CCCCCC', fontSize: 15, marginTop: 6, marginBottom: space.lg }}>
          Lights left on, blocking a driveway, damage, or something worse — type the plate and send the owner a message.
          Their details stay private.
        </Text>
        <View style={{ marginBottom: space.md }}>
          <PlateInput value={rego} onChangeText={(t) => setRego(t.toUpperCase())} placeholder="123ABC" returnKeyType="search" onSubmitEditing={search} />
        </View>
        <Select
          options={states}
          value={state}
          onChange={setState}
          title="Which state is the plate from?"
          accessibilityLabel={`State: ${state}`}
          kind="primary"
          style={{ marginBottom: space.md }}
        />
        <Button title="Look up plate" icon="search" onPress={search} busy={busy} />
      </View>

      {error ? <Notice text={error} /> : null}

      {result && !matches.length ? (
        <Card>
          <Plate center text={String(result._rego)} state={String(result._state)} />
          <P style={{ marginTop: space.sm }}>
            This plate isn't registered on Reggie Alerts in that state yet, so we can't reach the owner. If it's urgent, call 000 (or Policelink 131 444).
          </P>
        </Card>
      ) : null}
      {matches.map((v: any, i: number) => (
        <Card key={`${v.rego}-${v.state}-${i}`}>
          <Plate center text={String(v.rego)} state={String(v.state)} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: space.sm, marginBottom: space.sm, flexWrap: 'wrap' }}>
            {v.stolen ? <Badge text="Reported stolen" kind="danger" /> : null}
            {v.demo ? <Badge text="Example" kind="warn" /> : null}
          </View>
          {v.photo ? (
            <Image
              source={{ uri: String(v.photo) }}
              style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: colors.line, marginBottom: space.sm }}
              resizeMode="cover"
              accessibilityLabel={`Photo of ${[v.colour, v.make, v.model].filter(Boolean).join(' ') || 'the car'}`}
            />
          ) : null}
          <P style={{ fontWeight: '700' }}>{[v.year, v.colour, v.make, v.model].filter(Boolean).join(' ')}</P>
          {Array.isArray(v.features) && v.features.length ? <P muted>{v.features.join(' · ')}</P> : null}
          {v.owner_name ? <P muted>Owner: {v.owner_name}</P> : null}
          {v.stolen ? (
            <Notice
              kind="warn"
              text={
                mapOn(config, result)
                  ? "This vehicle has been reported stolen. Don't approach anyone. Report a sighting so the owner and police know where it is."
                  : `This vehicle has been reported stolen. Don't approach anyone. If it's happening now, call 000. Otherwise report it to police.${v.police_ref ? ` Police report number: ${v.police_ref}.` : ''}`
              }
            />
          ) : null}
          <View style={{ height: space.sm }} />
          {v.stolen && v.report_id ? (
            mapOn(config, result) ? (
              <Button title="Report a sighting" icon="eye" onPress={() => router.push({ pathname: '/stolen', params: { sighting: String(v.report_id) } })} />
            ) : (
              <Button title="Report a sighting" kind="danger" icon="call" onPress={() => callPolice(config)} />
            )
          ) : null}
          <Button
            title="Message the owner"
            kind={v.stolen ? 'outline' : 'primary'}
            icon="chatbubble-ellipses"
            onPress={() =>
              router.push({
                pathname: '/message',
                params: { rego: v.rego, state: v.state, photo: v.photo ? String(v.photo) : '', desc: [v.year, v.colour, v.make, v.model].filter(Boolean).join(' ') },
              })
            }
          />
          {v.owner_phone ? <Button title={`Call the owner (${v.owner_phone})`} kind="plain" icon="call-outline" onPress={() => Linking.openURL(`tel:${String(v.owner_phone).replace(/\s+/g, '')}`)} /> : null}
        </Card>
      ))}
      {result?.other_matches ? <P muted>Plates matched but not the details you typed.</P> : null}

      <H2 style={{ marginTop: space.md }}>Around Reggie Alerts</H2>
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
        <Row icon="warning-outline" title="Stolen vehicles" sub={mapOn(config, result) ? "See reported stolen cars and report sightings" : "See reported stolen cars and how to report a sighting"} onPress={() => router.push('/stolen')} />
        <Row icon="pricetags-outline" title="Cars for sale" sub="Browse cars with real service history" onPress={() => router.push('/sales')} />
        <Row icon="shield-checkmark-outline" title="Check a logbook certificate" sub="Confirm a Reggie Alerts logbook is genuine" onPress={() => router.push('/verify')} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.lg }}>
        <Ionicons name="call-outline" size={16} color={colors.muted} />
        <P muted style={{ flex: 1, fontSize: 13 }}>In an emergency always call 000 first.</P>
      </View>
    </Screen>
  );
}
