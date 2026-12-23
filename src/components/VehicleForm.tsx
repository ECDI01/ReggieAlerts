import React, { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { Upload } from '../lib/api';
import { cleanPlate } from '../lib/format';
import { pickPhotoOrPdf, pickPhotos } from '../lib/files';
import { C, F, S } from '../lib/theme';
import type { Vehicle } from '../lib/types';
import { Btn, Chips, Field, Icon, Note, Section, Select } from './ui';

const STATES = ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'ACT', 'NT'];
const COLOURS = ['White', 'Black', 'Silver', 'Grey', 'Blue', 'Red', 'Green', 'Yellow', 'Orange', 'Brown', 'Gold', 'Beige', 'Purple', 'Other'];
const FEATURES = ['Tinted windows', 'Roof racks', 'Bull bar', 'Tow bar', 'Mag wheels', 'Lift kit', 'Lowered', 'Snorkel', 'Canopy', 'Spotlights', 'Stickers or decals', 'Dent or scratch'];

export type VehicleValues = {
  rego: string;
  state: string;
  make: string;
  model: string;
  year: string;
  colour: string;
  features: string[];
  photo: Upload | null;
  document: Upload | null;
};

export function VehicleForm({ v, states, onSubmit, busy, submitLabel }: { v?: Vehicle; states?: string[]; onSubmit: (f: VehicleValues) => void; busy?: boolean; submitLabel: string }) {
  const [f, setF] = useState<VehicleValues>({
    rego: v?.rego ?? '',
    state: v?.state ?? 'QLD',
    make: v?.make ?? '',
    model: v?.model ?? '',
    year: v?.year ? String(v.year) : '',
    colour: v?.colour ?? '',
    features: v?.features ?? [],
    photo: null,
    document: null,
  });
  const [custom, setCustom] = useState('');
  const set = (k: keyof VehicleValues) => (val: any) => setF((x) => ({ ...x, [k]: val }));
  const featureOptions = Array.from(new Set([...FEATURES, ...f.features]));
  const years: string[] = [];
  for (let y = new Date().getFullYear() + 1; y >= 1950; y--) years.push(String(y));
  const photoUri = f.photo?.uri || v?.photo;

  return (
    <View style={{ gap: S.lg }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={photoUri ? 'Change the photo' : 'Add a photo'}
        onPress={async () => {
          const p = await pickPhotos(1);
          if (p[0]) set('photo')(p[0]);
        }}
        style={({ pressed }) => [{ aspectRatio: 16 / 9, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.field, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, pressed && { backgroundColor: C.hover }]}
      >
        {photoUri ? (
          <>
            <Image source={{ uri: photoUri }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
            <View style={{ position: 'absolute', right: 8, bottom: 8, backgroundColor: C.black, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <Icon name="camera" size={16} color={C.white} />
              <Text style={{ color: C.white, fontWeight: '800', fontSize: F.small }}>Change photo</Text>
            </View>
          </>
        ) : (
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Icon name="camera" size={30} color={C.sub} />
            <Text style={{ fontWeight: '800', color: C.text }}>Add a photo of your car</Text>
            <Text style={{ fontSize: F.small, color: C.sub }}>Helps people know it's the right car</Text>
          </View>
        )}
      </Pressable>

      {!v ? (
        <Section title="Plate">
          <View style={{ gap: S.md }}>
            <TextInput
              value={f.rego}
              onChangeText={(t) => set('rego')(cleanPlate(t))}
              placeholder="ABC123"
              placeholderTextColor="#C4C4C4"
              autoCapitalize="characters"
              autoCorrect={false}
              accessibilityLabel="Number plate"
              maxLength={10}
              style={{ backgroundColor: C.white, borderWidth: 3, borderColor: C.black, borderRadius: 10, textAlign: 'center', fontSize: 32, fontWeight: '900', letterSpacing: 4, color: C.black, paddingVertical: 8 }}
            />
            <Chips label="State the plate is from" options={states?.length ? states : STATES} value={[f.state]} onChange={(x) => x[0] && set('state')(x[0])} />
          </View>
        </Section>
      ) : null}

      <Section title="About the car">
        <View style={{ gap: S.md }}>
          <Field label="Make" value={f.make} onChangeText={set('make')} placeholder="e.g. Toyota" autoCapitalize="words" />
          <Field label="Model" value={f.model} onChangeText={set('model')} placeholder="e.g. HiLux" autoCapitalize="words" optional />
          <Select label="Year" value={f.year} options={years} onChange={set('year')} optional />
          <Select label="Colour" value={f.colour} options={COLOURS.includes(f.colour) || !f.colour ? COLOURS : [f.colour, ...COLOURS]} onChange={set('colour')} />
        </View>
      </Section>

      <Section title="Things that stand out">
        <View style={{ gap: S.md }}>
          <Text style={{ fontSize: F.small, color: C.sub, lineHeight: 18 }}>Shown to people who look up your plate, so they can be sure it's your car.</Text>
          <Chips options={featureOptions} value={f.features} onChange={(x) => set('features')(x.slice(0, 12))} multi />
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Field label="Add your own" value={custom} onChangeText={setCustom} placeholder="e.g. Red roof pod" maxLength={60} />
            </View>
            <Btn
              kind="line"
              label="Add"
              onPress={() => {
                const c = custom.trim();
                if (c && !f.features.includes(c)) set('features')([...f.features, c].slice(0, 12));
                setCustom('');
              }}
            />
          </View>
        </View>
      </Section>

      {!v ? (
        <Section title="Proof of ownership (optional)">
          <View style={{ gap: S.sm }}>
            <Note>Only needed if someone else registers the same plate. You can add your latest rego renewal now to save time later. Only our team sees it.</Note>
            <Btn
              kind="line"
              icon={f.document ? 'check' : 'paperclip'}
              label={f.document ? f.document.name || 'File added' : 'Add rego renewal (photo or PDF)'}
              onPress={async () => {
                const d = await pickPhotoOrPdf();
                if (d) set('document')(d);
              }}
            />
          </View>
        </Section>
      ) : null}

      <Btn label={submitLabel} busy={busy} onPress={() => onSubmit(f)} />
    </View>
  );
}
