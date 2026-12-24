import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, S, cap } from '../lib/theme';

export type IconName = React.ComponentProps<typeof Feather>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => (
  <Feather name={name} size={size} color={color} />
);

const LOGO = require('../../assets/header-logo.png');

/* ------------------------------------------------------------------ screen */

type ScreenProps = {
  title?: string;
  back?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: React.ReactNode;
  pad?: boolean;
};

/** Every screen: black header bar, then the page. */
export function Screen({ title, back, right, children, scroll = true, refreshing, onRefresh, footer, pad = true }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const body = (
    <View style={[pad && { padding: S.lg, gap: S.lg }, { paddingBottom: S.xxl }]}>{children}</View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.page }}>
      <View style={[st.head, { paddingTop: insets.top + 6 }]}>
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={st.headBtn}
          >
            <Icon name="chevron-left" size={26} color={C.white} />
          </Pressable>
        ) : (
          <Image source={LOGO} style={st.logo} resizeMode="contain" accessibilityLabel="Reggie Alerts" />
        )}
        <Text style={st.headTitle} numberOfLines={1}>
          {title}
        </Text>
        <View style={st.headRight}>{right}</View>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.red} colors={[C.red]} /> : undefined}
          >
            {body}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{children}</View>
        )}
        {footer ? <View style={[st.footer, { paddingBottom: Math.max(insets.bottom, S.md) }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/* ----------------------------------------------------------------- buttons */

type BtnProps = {
  label: string;
  onPress?: () => void;
  kind?: 'red' | 'black' | 'line' | 'ghost' | 'white';
  busy?: boolean;
  disabled?: boolean;
  icon?: IconName;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Btn({ label, onPress, kind = 'red', busy, disabled, icon, small, style }: BtnProps) {
  const bg = { red: C.red, black: C.black, line: C.white, ghost: 'transparent', white: C.white }[kind];
  const fg = { red: C.white, black: C.white, line: C.black, ghost: C.black, white: C.black }[kind];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        st.btn,
        small && st.btnSmall,
        { backgroundColor: bg, borderColor: kind === 'line' ? C.black : kind === 'ghost' ? 'transparent' : bg },
        pressed && { opacity: 0.85, backgroundColor: kind === 'red' ? C.redDark : kind === 'line' || kind === 'ghost' ? C.hover : bg },
        off && { opacity: 0.5 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={[st.btnText, small && { fontSize: F.small }, { color: fg }, kind === 'ghost' && { textDecorationLine: 'underline' }]}>{label}</Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ fields */

type FieldProps = TextInputProps & { label: string; hint?: string; error?: string; optional?: boolean };

export function Field({ label, hint, error, optional, style, ...rest }: FieldProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.label}>
        {label}
        {optional ? <Text style={st.optional}> (optional)</Text> : null}
      </Text>
      {hint ? <Text style={st.hint}>{hint}</Text> : null}
      <TextInput
        placeholderTextColor={C.faint}
        {...rest}
        onFocus={(e) => {
          setFocus(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          rest.onBlur?.(e);
        }}
        style={[st.input, rest.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }, focus && { borderColor: C.black }, !!error && { borderColor: C.red }, style]}
      />
      {error ? <Text style={st.err}>{error}</Text> : null}
    </View>
  );
}

type Opt = { value: string; label: string };
function opts(o: (string | Opt)[]): Opt[] {
  return o.map((x) => (typeof x === 'string' ? { value: x, label: x } : x));
}

/** A drop-down: tap to open a full list. */
export function Select({ label, value, options, onChange, placeholder = 'Choose', optional }: { label: string; value: string; options: (string | Opt)[]; onChange: (v: string) => void; placeholder?: string; optional?: boolean }) {
  const [open, setOpen] = useState(false);
  const list = opts(options);
  const cur = list.find((o) => o.value === value);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.label}>
        {label}
        {optional ? <Text style={st.optional}> (optional)</Text> : null}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${cur?.label ?? placeholder}`} onPress={() => setOpen(true)} style={[st.input, st.select]}>
        <Text style={{ fontSize: F.body, color: cur ? C.text : C.faint }}>{cur?.label ?? placeholder}</Text>
        <Icon name="chevron-down" />
      </Pressable>
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={st.scrim} onPress={() => setOpen(false)} />
        <View style={[st.sheet, { paddingBottom: insets.bottom + S.md }]}>
          <View style={st.sheetHead}>
            <Text style={st.sheetTitle}>{label}</Text>
            <Pressable accessibilityLabel="Close" hitSlop={12} onPress={() => setOpen(false)}>
              <Icon name="x" size={24} />
            </Pressable>
          </View>
          <ScrollView>
            {list.map((o) => {
              const on = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [st.opt, pressed && { backgroundColor: C.hover }, on && { backgroundColor: C.red }]}
                >
                  <Text style={[st.optText, on && { color: C.white }]}>{o.label}</Text>
                  {on ? <Icon name="check" color={C.white} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

/** Tap-to-pick chips. multi = several can be on. */
export function Chips({ label, options, value, onChange, multi }: { label?: string; options: (string | Opt)[]; value: string[]; onChange: (v: string[]) => void; multi?: boolean }) {
  return (
    <View style={{ gap: 8 }}>
      {label ? <Text style={st.label}>{label}</Text> : null}
      <View style={st.chips}>
        {opts(options).map((o) => {
          const on = value.includes(o.value);
          return (
            <Pressable
              key={o.value}
              accessibilityRole={multi ? 'checkbox' : 'radio'}
              accessibilityState={{ checked: on }}
              onPress={() => onChange(multi ? (on ? value.filter((x) => x !== o.value) : [...value, o.value]) : [o.value])}
              style={({ pressed }) => [st.chip, pressed && !on && { backgroundColor: C.hover }, on && st.chipOn]}
            >
              <Text style={[st.chipText, on && { color: C.white }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Toggle({ label, hint, value, onChange, disabled }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value, disabled }} disabled={disabled} onPress={() => onChange(!value)} style={[st.toggle, disabled && { opacity: 0.5 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: F.body, fontWeight: '700', color: C.text }}>{label}</Text>
        {hint ? <Text style={st.hint}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.red, false: C.field }} thumbColor={C.white} />
    </Pressable>
  );
}

/* --------------------------------------------------------------- date field */

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A date as YYYY-MM-DD, picked from a month calendar. */
export function DateField({ label, value, onChange, optional, hint }: { label: string; value: string; onChange: (v: string) => void; optional?: boolean; hint?: string }) {
  const [open, setOpen] = useState(false);
  const base = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T00:00:00') : new Date();
  const [y, setY] = useState(base.getFullYear());
  const [m, setM] = useState(base.getMonth());
  const insets = useSafeAreaInsets();
  const first = new Date(y, m, 1).getDay();
  const lead = (first + 6) % 7; // weeks start Monday
  const days = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const iso = (d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const shown = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${parseInt(value.slice(8), 10)} ${MONTH_NAMES[parseInt(value.slice(5, 7), 10) - 1]} ${value.slice(0, 4)}` : '';
  const step = (d: number) => {
    let nm = m + d;
    let ny = y;
    if (nm < 0) {
      nm = 11;
      ny--;
    } else if (nm > 11) {
      nm = 0;
      ny++;
    }
    setM(nm);
    setY(ny);
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.label}>
        {label}
        {optional ? <Text style={st.optional}> (optional)</Text> : null}
      </Text>
      {hint ? <Text style={st.hint}>{hint}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${shown || 'choose a date'}`} onPress={() => setOpen(true)} style={[st.input, st.select, { flex: 1 }]}>
          <Text style={{ fontSize: F.body, color: shown ? C.text : C.faint }}>{shown || 'Choose a date'}</Text>
          <Icon name="calendar" />
        </Pressable>
        {optional && value ? <Btn kind="line" small label="Clear" onPress={() => onChange('')} /> : null}
      </View>
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={st.scrim} onPress={() => setOpen(false)} />
        <View style={[st.sheet, { paddingBottom: insets.bottom + S.lg }]}>
          <View style={st.sheetHead}>
            <Pressable accessibilityLabel="Previous month" hitSlop={12} onPress={() => step(-1)}>
              <Icon name="chevron-left" size={26} />
            </Pressable>
            <Text style={st.sheetTitle}>
              {MONTH_NAMES[m]} {y}
            </Text>
            <Pressable accessibilityLabel="Next month" hitSlop={12} onPress={() => step(1)}>
              <Icon name="chevron-right" size={26} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', paddingHorizontal: S.md }}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <Text key={i} style={st.calHead}>
                {d}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: S.md }}>
            {cells.map((d, i) => {
              const on = d !== null && iso(d) === value;
              return (
                <Pressable
                  key={i}
                  disabled={d === null}
                  accessibilityLabel={d ? `${d} ${MONTH_NAMES[m]}` : undefined}
                  onPress={() => {
                    if (d) {
                      onChange(iso(d));
                      setOpen(false);
                    }
                  }}
                  style={({ pressed }) => [st.calCell, pressed && d !== null && { backgroundColor: C.hover }, on && { backgroundColor: C.red }]}
                >
                  <Text style={[{ fontSize: F.body, fontWeight: '600', color: C.text }, on && { color: C.white }]}>{d ?? ''}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, padding: S.md }}>
            <Btn
              kind="line"
              small
              label="Today"
              onPress={() => {
                const t = new Date();
                onChange(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`);
                setOpen(false);
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ------------------------------------------------------------- plate, cards */

/** The number plate. The only rounded thing in the app. */
export function Plate({ rego, state, size = 'md', onDark, center }: { rego: string; state?: string; size?: 'sm' | 'md' | 'lg'; onDark?: boolean; center?: boolean }) {
  const fs = { sm: 15, md: 20, lg: 34 }[size];
  return (
    <View style={{ alignItems: 'center', alignSelf: center ? 'center' : 'flex-start' }} accessibilityLabel={`Plate ${rego.split('').join(' ')}${state ? ', ' + state : ''}`}>
      <View style={[st.plate, size === 'lg' && { paddingHorizontal: 22, paddingVertical: 8, borderWidth: 3, borderRadius: 8 }, size === 'sm' && { paddingHorizontal: 8, paddingVertical: 2 }]}>
        <Text style={[st.plateText, { fontSize: fs }]}>{rego}</Text>
      </View>
      {state ? <Text style={[st.plateState, size === 'lg' && { fontSize: 13 }, onDark && { color: C.white }]}>{state}</Text> : null}
    </View>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  if (onPress)
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [st.card, pressed && { backgroundColor: C.hover }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[st.card, style]}>{children}</View>;
}

export function Section({ title, right, children }: { title: string; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <View style={{ gap: S.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={cap}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text }}>{children}</Text>;
}

export function P({ children, sub, style }: { children: React.ReactNode; sub?: boolean; style?: any }) {
  return <Text style={[{ fontSize: F.body, lineHeight: 22, color: sub ? C.sub : C.text }, style]}>{children}</Text>;
}

/** A tappable list row. */
export function Item({ icon, title, sub, right, badge, onPress, danger }: { icon?: IconName; title: string; sub?: string; right?: React.ReactNode; badge?: number; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => [st.item, pressed && { backgroundColor: C.hover }]}>
      {icon ? <Icon name={icon} size={20} color={danger ? C.red : C.text} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: F.body, fontWeight: '700', color: danger ? C.red : C.text }}>{title}</Text>
        {sub ? <Text style={st.hint}>{sub}</Text> : null}
      </View>
      {badge ? <Badge n={badge} /> : null}
      {right}
      {onPress ? <Icon name="chevron-right" size={18} color={C.faint} /> : null}
    </Pressable>
  );
}

export function Badge({ n, label }: { n?: number; label?: string }) {
  return (
    <View style={st.badge}>
      <Text style={st.badgeText}>{label ?? (n && n > 99 ? '99+' : n)}</Text>
    </View>
  );
}

export function Tag({ label, kind = 'line' }: { label: string; kind?: 'red' | 'black' | 'line' }) {
  const bg = kind === 'red' ? C.red : kind === 'black' ? C.black : C.white;
  return (
    <View style={[st.tag, { backgroundColor: bg, borderColor: kind === 'line' ? C.field : bg }]}>
      <Text style={[st.tagText, { color: kind === 'line' ? C.text : C.white }]}>{label}</Text>
    </View>
  );
}

/** True for plain words (a string, a number, or a mix of them), which must sit inside <Text>. */
function isText(c: React.ReactNode): boolean {
  if (typeof c === 'string' || typeof c === 'number') return true;
  return Array.isArray(c) && c.length > 0 && c.every((x) => typeof x === 'string' || typeof x === 'number' || x === null || x === false || x === undefined);
}

export function Note({ children, kind = 'info', title }: { children?: React.ReactNode; kind?: 'info' | 'warn' | 'ok'; title?: string }) {
  return (
    <View style={[st.note, kind === 'warn' && { borderLeftColor: C.red, backgroundColor: C.redTint }, kind === 'ok' && { borderLeftColor: C.black }]}>
      {title ? <Text style={{ fontWeight: '800', fontSize: F.body, color: C.text }}>{title}</Text> : null}
      {isText(children) ? <Text style={{ fontSize: F.small, lineHeight: 19, color: C.text }}>{children}</Text> : children}
    </View>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={st.stat}>
      <Text style={cap}>{label}</Text>
      <Text style={{ fontSize: 22, fontWeight: '900', color: C.text }} numberOfLines={1} adjustsFontSizeToFit>
        {value || '–'}
      </Text>
      {sub ? <Text style={st.hint}>{sub}</Text> : null}
    </View>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={{ padding: S.xxl, alignItems: 'center', gap: S.md }}>
      <ActivityIndicator color={C.red} size="large" />
      <Text style={st.hint}>{label}</Text>
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Note kind="warn" title="Something went wrong">
      <Text style={{ fontSize: F.small, color: C.text }}>{message}</Text>
      {onRetry ? <Btn small kind="line" label="Try again" onPress={onRetry} style={{ alignSelf: 'flex-start', marginTop: 6 }} /> : null}
    </Note>
  );
}

export function Empty({ icon = 'inbox', title, body, action }: { icon?: IconName; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <View style={st.empty}>
      <Icon name={icon} size={32} color={C.faint} />
      <Text style={{ fontSize: F.large, fontWeight: '800', color: C.text, textAlign: 'center' }}>{title}</Text>
      {body ? <Text style={[st.hint, { textAlign: 'center' }]}>{body}</Text> : null}
      {action}
    </View>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" style={st.err}>
      {message}
    </Text>
  );
}

export const st = StyleSheet.create({
  head: { backgroundColor: C.black, flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.lg, paddingBottom: 12 },
  headBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
  logo: { width: 63, height: 30 },
  headTitle: { flex: 1, color: C.white, fontSize: F.large, fontWeight: '800' },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  footer: { backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: S.lg, paddingTop: S.md, gap: S.sm },
  btn: { minHeight: 50, paddingHorizontal: S.lg, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnSmall: { minHeight: 38, paddingHorizontal: S.md },
  btnText: { fontSize: F.body, fontWeight: '800' },
  label: { fontSize: F.small, fontWeight: '800', color: C.text },
  optional: { fontWeight: '500', color: C.sub },
  hint: { fontSize: F.small, color: C.sub, lineHeight: 18 },
  err: { fontSize: F.small, color: C.red, fontWeight: '700' },
  input: { minHeight: 50, borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, paddingHorizontal: 14, fontSize: F.body, color: C.text },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { backgroundColor: C.white, maxHeight: '75%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: S.lg, borderBottomWidth: 1, borderBottomColor: C.line },
  sheetTitle: { fontSize: F.large, fontWeight: '900', color: C.text },
  opt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, minHeight: 52, borderBottomWidth: 1, borderBottomColor: C.line },
  optText: { fontSize: F.body, fontWeight: '600', color: C.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderColor: C.field, backgroundColor: C.white, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' },
  chipOn: { backgroundColor: C.red, borderColor: C.red },
  chipText: { fontSize: F.small, fontWeight: '700', color: C.text },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md },
  calHead: { width: `${100 / 7}%`, textAlign: 'center', fontSize: F.tiny, fontWeight: '900', color: C.sub, paddingVertical: 6 },
  calCell: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
  plate: { backgroundColor: C.white, borderWidth: 2, borderColor: C.black, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 4 },
  plateText: { fontWeight: '900', color: C.black, letterSpacing: 2 },
  plateState: { fontSize: 10, fontWeight: '900', color: C.text, letterSpacing: 1, marginTop: 2 },
  card: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.lg, gap: S.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, paddingHorizontal: S.lg, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  badge: { minWidth: 22, height: 22, paddingHorizontal: 6, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: C.white, fontSize: 12, fontWeight: '900' },
  tag: { borderWidth: 1.5, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  tagText: { fontSize: F.tiny, fontWeight: '900', letterSpacing: 0.6 },
  note: { borderLeftWidth: 4, borderLeftColor: C.black, backgroundColor: C.white, padding: S.md, gap: 4 },
  stat: { flex: 1, minWidth: '45%', backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.md, gap: 4 },
  empty: { alignItems: 'center', gap: S.sm, padding: S.xl, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
});
