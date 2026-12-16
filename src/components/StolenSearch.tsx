import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { api } from '../lib/api';
import { space } from '../lib/theme';
import { Button, Card, Label, P, Select } from './ui';

export type StolenQuery = { state?: string; city?: string; suburb?: string; within?: string };

type Places = { states: string[]; all: string[]; cities: Record<string, string[]>; suburbs: Record<string, string[]>; distances: number[] };

const STATES = ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT'];

/** Narrow stolen vehicles to a state, city and suburb, plus the areas around it. */
export function StolenSearch({ onSearch, note }: { onSearch: (q: StolenQuery) => void; note?: string }) {
  const [places, setPlaces] = useState<Places | null>(null);
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [suburb, setSuburb] = useState('');
  const [within, setWithin] = useState('0');
  const [shown, setShown] = useState('');

  useEffect(() => {
    api.get<Places>('stolen/places').then(setPlaces).catch(() => {});
  }, []);

  const cities = useMemo(() => {
    const c = places?.cities ?? {};
    const list = (state ? [state] : Object.keys(c)).flatMap((k) => c[k] ?? []);
    return [...new Set(list)].sort();
  }, [places, state]);

  const suburbs = useMemo(() => {
    const s = places?.suburbs ?? {};
    const list = Object.keys(s)
      .filter((k) => {
        const [st, ct] = k.split('|');
        return (!state || st === state) && (!city || ct.toLowerCase() === city.toLowerCase());
      })
      .flatMap((k) => s[k]);
    return [...new Set(list)].sort();
  }, [places, state, city]);

  const distances = places?.distances?.length ? places.distances : [0, 5, 10, 25, 50, 100];
  const hasPlace = !!(city || suburb);

  const search = (q?: StolenQuery) => {
    const query: StolenQuery = q ?? {
      ...(state ? { state } : {}),
      ...(city ? { city } : {}),
      ...(suburb ? { suburb } : {}),
      ...(hasPlace && within !== '0' ? { within } : {}),
    };
    const where = [query.suburb, query.city, query.state].filter(Boolean).join(', ');
    setShown(where ? `Showing ${where}${query.within ? ` and ${query.within} km around` : ''}.` : '');
    onSearch(query);
  };

  const clear = () => {
    setState('');
    setCity('');
    setSuburb('');
    setWithin('0');
    search({});
  };

  return (
    <Card>
      <Label>Search by area</Label>
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.sm }}>
        <Select
          compact
          kind="primary"
          style={{ flex: 1 }}
          title="State"
          accessibilityLabel="State"
          options={[{ value: '', label: 'All states' }, ...STATES.map((s) => ({ value: s, label: s }))]}
          value={state}
          onChange={(v) => {
            setState(v);
            setCity('');
            setSuburb('');
          }}
        />
        <Select
          compact
          style={{ flex: 1 }}
          title="City or town"
          accessibilityLabel="City or town"
          options={[{ value: '', label: 'Any city' }, ...cities.map((c) => ({ value: c, label: c }))]}
          value={city}
          onChange={(v) => {
            setCity(v);
            setSuburb('');
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.sm }}>
        <Select
          compact
          style={{ flex: 1 }}
          title="Suburb"
          accessibilityLabel="Suburb"
          options={[{ value: '', label: 'Any suburb' }, ...suburbs.map((c) => ({ value: c, label: c }))]}
          value={suburb}
          onChange={setSuburb}
        />
        <Select
          compact
          style={{ flex: 1, opacity: hasPlace ? 1 : 0.5 }}
          title="Surrounding areas"
          accessibilityLabel="Surrounding areas"
          options={distances.map((d) => ({ value: String(d), label: d ? `Within ${d} km` : 'This area only' }))}
          value={hasPlace ? within : '0'}
          onChange={(v) => hasPlace && setWithin(v)}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button compact title="Search" icon="search" onPress={() => search()} style={{ flex: 1, marginBottom: 0 }} />
        <Button compact title="Clear" kind="outline" onPress={clear} style={{ flex: 1, marginBottom: 0 }} />
      </View>
      {note || shown ? <P muted style={{ marginTop: space.sm, fontSize: 13 }}>{note || shown}</P> : null}
    </Card>
  );
}

/** "Smithfield, Cairns QLD · 4.2 km away" for a stolen listing. */
export function placeText(v: any): string {
  const p = v?.place ?? {};
  const where = [p.suburb, p.city].filter(Boolean).join(', ');
  if (!where && !p.state) return '';
  const dist = typeof v.distance_km === 'number' ? ` · ${v.distance_km < 1 ? 'under 1' : v.distance_km < 10 ? v.distance_km.toFixed(1) : Math.round(v.distance_km)} km away` : '';
  return `${where ? `${where} ` : ''}${p.state ?? ''}${dist}`.trim();
}
