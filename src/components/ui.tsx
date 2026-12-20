import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Switch,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, font, radius, space } from '../lib/theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Screen({
  children,
  refreshing,
  onRefresh,
  padded = true,
}: {
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  padded?: boolean;
}) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.page }}
      contentContainerStyle={padded ? { padding: space.lg, paddingBottom: space.xxl * 2 } : undefined}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.magenta} colors={[colors.magenta]} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[s.h2, style]}>{children}</Text>;
}
export function P({ children, muted, style, numberOfLines }: { children: React.ReactNode; muted?: boolean; style?: any; numberOfLines?: number }) {
  return (
    <Text numberOfLines={numberOfLines} style={[s.p, muted && { color: colors.muted }, style]}>
      {children}
    </Text>
  );
}
export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  busy,
  disabled,
  icon,
  style,
  compact,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'dark' | 'outline' | 'danger' | 'plain';
  busy?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  /** Smaller text kept on one line (for buttons side by side). */
  compact?: boolean;
}) {
  const bg =
    kind === 'primary' ? colors.magenta : kind === 'dark' ? colors.charcoal : kind === 'danger' ? colors.danger : 'transparent';
  const fg = kind === 'outline' || kind === 'plain' ? (kind === 'outline' ? colors.charcoal : colors.magenta) : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.button,
        { backgroundColor: bg },
        kind === 'outline' && { borderWidth: 1.5, borderColor: colors.charcoal },
        (disabled || busy) && { opacity: 0.5 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: compact ? 6 : 8, maxWidth: '100%' }}>
          {icon ? <Ionicons name={icon} size={compact ? 16 : 18} color={fg} /> : null}
          <Text
            style={[s.buttonText, { color: fg, textAlign: 'center', flexShrink: 1 }, compact && { fontSize: 13 }]}
            numberOfLines={compact ? 1 : undefined}
            adjustsFontSizeToFit={compact}
            minimumFontScale={0.8}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label?: string; hint?: string }) {
  return (
    <View style={{ marginBottom: space.md }}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[s.input, props.multiline && { minHeight: 100, textAlignVertical: 'top' }, props.style]}
      />
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

/** Tappable pills for choosing one option (or several with multi). */
export function Choice({
  options,
  value,
  onChange,
  multi,
}: {
  options: { value: string; label: string }[];
  value: string | string[];
  onChange: (v: any) => void;
  multi?: boolean;
}) {
  const selected = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: space.md }}>
      {options.map((o) => {
        const on = selected(o.value);
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (multi) {
                const arr = Array.isArray(value) ? value : [];
                onChange(on ? arr.filter((x) => x !== o.value) : [...arr, o.value]);
              } else onChange(o.value);
            }}
            style={[s.chip, on && { backgroundColor: colors.charcoal, borderColor: colors.charcoal }]}
          >
            <Text style={{ color: on ? colors.white : colors.text, fontWeight: '600', fontSize: font.small }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A drop-down: shows the chosen option on a button; tap it to pick from a list.
 * kind="primary" fills the button with the theme colour (red in the Reggie theme).
 */
export function Select({
  options,
  value,
  onChange,
  title,
  kind = 'light',
  style,
  accessibilityLabel,
  compact,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  title?: string;
  kind?: 'light' | 'primary';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /** Smaller, for several drop-downs in a row. */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const fg = kind === 'primary' ? colors.white : colors.text;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityHint="Opens a list to choose from"
        style={({ pressed }) => [
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: compact ? 4 : 8,
            minHeight: compact ? 44 : 48,
            paddingHorizontal: compact ? 10 : 14,
            borderRadius: radius.md,
            backgroundColor: kind === 'primary' ? colors.magenta : colors.white,
            borderWidth: kind === 'primary' ? 0 : 1,
            borderColor: colors.line,
          },
          pressed && { opacity: 0.85 },
          style,
        ]}
      >
        {compact ? null : <View style={{ width: 20 }} />}
        <Text style={{ flex: 1, textAlign: 'center', color: fg, fontSize: compact ? 14 : 17, fontWeight: compact ? '700' : '800', letterSpacing: compact ? 0 : 0.5 }} numberOfLines={1}>
          {current?.label ?? value}
        </Text>
        <Ionicons name="chevron-down" size={compact ? 16 : 20} color={fg} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: space.xl }} onPress={() => setOpen(false)}>
          <Pressable style={{ backgroundColor: colors.white, borderRadius: radius.lg, maxHeight: '80%', overflow: 'hidden' }} onPress={() => {}}>
            {title ? (
              <Text style={{ fontSize: font.large, fontWeight: '800', color: colors.text, padding: space.lg, paddingBottom: space.sm }}>{title}</Text>
            ) : null}
            <ScrollView>
              {options.map((o) => {
                const on = o.value === value;
                return (
                  <Pressable
                    key={o.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: space.lg, borderTopWidth: 1, borderTopColor: colors.line },
                      // Every choice on white; only the one picked is red.
                      { backgroundColor: on ? colors.magenta : colors.white },
                      pressed && !on && { backgroundColor: colors.page },
                    ]}
                  >
                    <Text style={{ fontSize: font.body, fontWeight: on ? '800' : '600', color: on ? colors.white : colors.text }}>{o.label}</Text>
                    {on ? <Ionicons name="checkmark" size={20} color={colors.white} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** On/off switch in the Reggie colours: red when on, grey when off, white knob. */
export function Toggle({ value, onValueChange, accessibilityLabel }: { value: boolean; onValueChange: (v: boolean) => void; accessibilityLabel?: string }) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ true: colors.magenta, false: '#BDBDBD' }}
      thumbColor={colors.white}
      ios_backgroundColor="#BDBDBD"
    />
  );
}

/** A full-width heading strip: red for messages about cars, black for car sales and business. */
export function HeadingBar({ text, tone = 'red', style }: { text: string; tone?: 'red' | 'black'; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: tone === 'red' ? colors.magenta : colors.charcoal, paddingVertical: 10, paddingHorizontal: space.md, marginBottom: space.sm }, style]}>
      <Text style={{ color: colors.white, fontWeight: '800', fontSize: 16 }} accessibilityRole="header">
        {text}
      </Text>
    </View>
  );
}

export function Loading({ text }: { text?: string }) {
  return (
    <View style={{ padding: space.xxl, alignItems: 'center' }}>
      <ActivityIndicator color={colors.magenta} size="large" />
      {text ? <P muted style={{ marginTop: space.md }}>{text}</P> : null}
    </View>
  );
}

export function Notice({ text, kind = 'error', onRetry }: { text: string; kind?: 'error' | 'ok' | 'info' | 'warn'; onRetry?: () => void }) {
  const map = {
    error: [colors.dangerTint, colors.danger, 'alert-circle'],
    ok: [colors.okTint, colors.ok, 'checkmark-circle'],
    info: [colors.magentaTint, colors.magentaDark, 'information-circle'],
    warn: [colors.warnTint, colors.warn, 'warning'],
  } as const;
  const [bg, fg, icon] = map[kind];
  return (
    <View style={[s.notice, { backgroundColor: bg }]}>
      <Ionicons name={icon as IconName} size={20} color={fg} />
      <Text style={{ color: fg, flex: 1, fontSize: font.body }}>{text}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry}>
          <Text style={{ color: fg, fontWeight: '700' }}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Empty({ icon = 'file-tray-outline', title, text }: { icon?: IconName; title: string; text?: string }) {
  return (
    <View style={{ alignItems: 'center', padding: space.xxl }}>
      <Ionicons name={icon} size={40} color={colors.muted} />
      <Text style={[s.h2, { marginTop: space.md, textAlign: 'center' }]}>{title}</Text>
      {text ? <P muted style={{ textAlign: 'center' }}>{text}</P> : null}
    </View>
  );
}

export function Row({ icon, title, sub, right, onPress }: { icon?: IconName; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.page }]}>
      {icon ? (
        <View style={[s.rowIcon, { backgroundColor: colors.magentaTint }]}>
          <Ionicons name={icon} size={20} color={colors.magenta} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: font.body, fontWeight: '600', color: colors.text }}>{title}</Text>
        {sub ? <Text style={{ fontSize: font.small, color: colors.muted, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null)}
    </Pressable>
  );
}

export function Badge({ text, kind = 'dark' }: { text: string; kind?: 'dark' | 'magenta' | 'ok' | 'warn' | 'danger' }) {
  const bg = { dark: colors.charcoal, magenta: colors.magenta, ok: colors.ok, warn: colors.warn, danger: colors.danger }[kind];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 0, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text style={{ color: colors.white, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{text}</Text>
    </View>
  );
}

/** A number plate: white, with the double black border (outer edge, white gap, thin inner line) like the website. */
/** A rego plate with the plate number only. The state always sits outside the plate, to its right. */
export function Plate({ text, state, center }: { text: string; state?: string; center?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: center ? 'center' : 'flex-start', maxWidth: '100%' }}>
      <View style={{ flexShrink: 1, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.charcoal, borderRadius: 7, padding: 2 }}>
        <View style={{ borderWidth: 1.5, borderColor: colors.charcoal, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 5 }}>
          {/* Always one line: long plates shrink to fit. */}
          <Text style={[s.plateText, { color: colors.charcoal, textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {text}
          </Text>
        </View>
      </View>
      {state ? (
        <Text style={{ color: colors.charcoal, fontWeight: '900', fontSize: 15, letterSpacing: 1 }} maxFontSizeMultiplier={1.2} accessibilityLabel={`State ${state}`}>
          {state}
        </Text>
      ) : null}
    </View>
  );
}

/** The big plate-shaped box you type a rego into. */
export function PlateInput(props: React.ComponentProps<typeof TextInput>) {
  return (
    <View
      style={{
        backgroundColor: colors.white,
        borderWidth: 2,
        borderColor: colors.charcoal,
        borderRadius: 9,
        padding: 3,
        shadowColor: '#000',
        shadowOpacity: 0.45,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 8 },
        elevation: 10,
      }}
    >
      <View style={{ borderWidth: 1.5, borderColor: colors.charcoal, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 10 }}>
        <TextInput
          placeholderTextColor="#D4D5D9"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={10}
          multiline={false}
          numberOfLines={1}
          accessibilityLabel="Registration plate"
          {...props}
          style={[{ width: '100%', minHeight: 48, fontSize: 32, fontWeight: '900', letterSpacing: 2, textAlign: 'center', color: colors.charcoal, paddingVertical: 4, paddingHorizontal: 0, includeFontPadding: false }, props.style]}
        />
      </View>
    </View>
  );
}

export function Gap({ h = space.md }: { h?: number }) {
  return <View style={{ height: h }} />;
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  h1: { fontSize: font.title, fontWeight: '800', color: colors.text, marginBottom: space.sm },
  h2: { fontSize: font.large, fontWeight: '700', color: colors.text, marginBottom: space.xs },
  p: { fontSize: font.body, color: colors.text, lineHeight: 21 },
  label: { fontSize: font.small, fontWeight: '700', color: colors.text, marginBottom: 6 },
  hint: { fontSize: 12, color: colors.muted, marginTop: 4 },
  button: { borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  buttonText: { fontSize: font.body, fontWeight: '700' },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: font.body,
    color: colors.text,
  },
  chip: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 0, paddingHorizontal: 14, paddingVertical: 8 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: space.md, borderRadius: radius.md, marginBottom: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.line },
  rowIcon: { width: 36, height: 36, borderRadius: 0, backgroundColor: colors.magentaTint, alignItems: 'center', justifyContent: 'center' },
  plate: { borderWidth: 2, borderColor: colors.charcoal, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start', backgroundColor: colors.white },
  plateText: { fontWeight: '800', letterSpacing: 1.5, color: colors.charcoal, fontSize: font.body },
});
