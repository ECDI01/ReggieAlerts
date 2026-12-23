import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../../lib/session';
import { C } from '../../lib/theme';

const TABS: Record<string, { label: string; icon: React.ComponentProps<typeof Feather>['name'] }> = {
  index: { label: 'Find', icon: 'search' },
  garage: { label: 'Garage', icon: 'truck' },
  more: { label: 'More', icon: 'menu' },
};

function Bar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { me } = useSession();
  const garageBadge = (me?.vehicles ?? []).reduce((n, v) => n + (v.unread || 0) + (v.pending_logs || 0) + (v.mech_requests || 0), 0);
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {state.routes.map((r: any, i: number) => {
        const t = TABS[r.name];
        if (!t) return null;
        const on = state.index === i;
        const badge = r.name === 'garage' ? garageBadge : 0;
        return (
          <Pressable
            key={r.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label + (badge ? `, ${badge} new` : '')}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigation.navigate(r.name);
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
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <Bar {...p} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="garage" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line },
  tab: { flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 4, gap: 3 },
  mark: { position: 'absolute', top: 0, left: '25%', right: '25%', height: 3 },
  label: { fontSize: 11, fontWeight: '800', color: C.text },
  badge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: C.white, fontSize: 10, fontWeight: '900' },
});
