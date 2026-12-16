import { Ionicons } from '@expo/vector-icons';
import { router, useSegments } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { colors } from '../lib/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export const TABS: { name: string; label: string; icon: IconName; path: string }[] = [
  { name: 'index', label: 'Find', icon: 'search', path: '/(tabs)' },
  { name: 'garage', label: 'Garage', icon: 'car-sport', path: '/(tabs)/garage' },
  { name: 'messages', label: 'Messages', icon: 'chatbubbles', path: '/(tabs)/messages' },
  { name: 'directory', label: 'Services', icon: 'construct', path: '/(tabs)/directory' },
  { name: 'more', label: 'More', icon: 'menu', path: '/(tabs)/more' },
];

/** Which tab a screen belongs to, so the right one stays lit on inner pages. */
function tabFor(segments: string[]): string {
  const [a, b] = segments;
  if (a === '(tabs)') return b ?? 'index';
  if (a === 'vehicle' || a === 'log') return 'garage';
  if (a === 'messages') return 'messages';
  if (a === 'directory') return 'directory';
  return 'more';
}

/**
 * The bottom menu. Used as the tab bar on the five main screens, and added under
 * every other screen too, so it's always there.
 */
export function BottomNav({ active, onPress }: { active?: string; onPress?: (name: string) => void }) {
  const segments = useSegments() as string[];
  const { me } = useAuth();
  const insets = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(false);
  const unread = Number(me?.messages?.total ?? 0);
  const current = active ?? tabFor(segments);

  useEffect(() => {
    // Hide while typing so it doesn't sit on top of the keyboard.
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboard) return null;

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: colors.charcoal,
        borderTopWidth: 1,
        borderTopColor: colors.charcoalLine,
        paddingBottom: Math.max(insets.bottom, 6),
        paddingTop: 6,
      }}
    >
      {TABS.map((t) => {
        const on = t.name === current;
        const tint = on ? colors.magenta : '#A0A0A0';
        return (
          <Pressable
            key={t.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.name === 'messages' && unread ? `${t.label}, ${unread} unread` : t.label}
            onPress={() => (onPress ? onPress(t.name) : router.navigate(t.path as any))}
            style={({ pressed }) => [{ flex: 1, alignItems: 'center', paddingVertical: 2, paddingHorizontal: 1, minWidth: 0 }, pressed && { opacity: 0.7 }]}
          >
            <View>
              <Ionicons name={t.icon} size={24} color={tint} />
              {t.name === 'messages' && unread > 0 ? (
                <View style={{ position: 'absolute', top: -4, right: -10, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 0, backgroundColor: colors.magenta, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.white, fontSize: 11, fontWeight: '800' }}>{unread > 99 ? '99+' : unread}</Text>
                </View>
              ) : null}
            </View>
            <Text style={{ color: tint, fontSize: 10, fontWeight: on ? '800' : '600', marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.15}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** True on the five main screens (they draw the menu as their tab bar). */
export function useOnTabScreen() {
  const segments = useSegments() as string[];
  return segments[0] === '(tabs)';
}
