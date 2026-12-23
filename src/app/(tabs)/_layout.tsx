import { Feather } from '@expo/vector-icons';
import { router, Tabs, useSegments } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../../lib/session';
import { C } from '../../lib/theme';

const TABS: { name: string; path: '/' | '/garage' | '/events' | '/messages' | '/services' | '/more'; label: string; icon: React.ComponentProps<typeof Feather>['name'] }[] = [
  { name: 'index', path: '/', label: 'Find', icon: 'search' },
  { name: 'garage', path: '/garage', label: 'Garage', icon: 'truck' },
  { name: 'events', path: '/events', label: 'Events', icon: 'calendar' },
  { name: 'messages', path: '/messages', label: 'Messages', icon: 'message-square' },
  { name: 'services', path: '/services', label: 'Services', icon: 'tool' },
  { name: 'more', path: '/more', label: 'More', icon: 'menu' },
];

/**
 * The bottom menu. It works out the current tab and moves with router.navigate
 * itself, because this version of the router doesn't pass `navigation` to a custom tab bar.
 */
function Bar() {
  const insets = useSafeAreaInsets();
  const segments = useSegments() as string[];
  const { me } = useSession();
  const current = segments[0] === '(tabs)' ? (segments[1] ?? 'index') : 'index';
  const garageBadge = (me?.vehicles ?? []).reduce((n, v) => n + (v.pending_logs || 0) + (v.mech_requests || 0), 0);
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {TABS.map((t) => {
        const on = current === t.name;
        const badge = t.name === 'garage' ? garageBadge : t.name === 'messages' ? Number(me?.messages?.total ?? 0) : 0;
        return (
          <Pressable
            key={t.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label + (badge ? `, ${badge} new` : '')}
            onPress={() => {
              if (!on) router.navigate(t.path);
            }}
            style={({ pressed }) => [s.tab, pressed && { backgroundColor: C.hover }]}
          >
            <View style={[s.mark, on && { backgroundColor: C.red }]} />
            <View>
              <Feather name={t.icon} size={22} color={on ? C.red : C.text} />
              {badge ? (
                <View style={s.badge}>
                  <Text style={s.badgeText}>{badge > 9 ? '9+' : badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[s.label, on && { color: C.red }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={() => <Bar />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="garage" />
      <Tabs.Screen name="events" />
      <Tabs.Screen name="messages" />
      <Tabs.Screen name="services" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line },
  tab: { flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 4, gap: 3 },
  mark: { position: 'absolute', top: 0, left: '25%', right: '25%', height: 3 },
  label: { fontSize: 10.5, fontWeight: '800', color: C.text },
  badge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: C.white, fontSize: 10, fontWeight: '900' },
});
