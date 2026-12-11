import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useAuth } from '../../lib/auth';
import { BottomNav } from '../../components/BottomNav';
import { HeaderLeft, HeaderTitle } from '../../components/HeaderTitle';
import { colors } from '../../lib/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function icon(name: IconName) {
  return ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={String(color)} size={size} />;
}

export default function TabsLayout() {
  const { me } = useAuth();
  const unread = Number(me?.messages?.total ?? 0) || undefined;

  return (
    <Tabs
      // The menu works out which tab is showing and moves with router.navigate itself:
      // this version of the router doesn't pass `navigation` to a custom tab bar.
      tabBar={() => <BottomNav />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.charcoal },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        headerTitleAlign: 'center',
        headerTitle: (props: any) => <HeaderTitle tintColor={props.tintColor}>{props.children}</HeaderTitle>,
        headerLeft: () => <HeaderLeft />,
        tabBarActiveTintColor: colors.magenta,
        tabBarInactiveTintColor: '#A0A0A0',
        tabBarStyle: { backgroundColor: colors.charcoal, borderTopColor: colors.charcoalLine },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Find owner', tabBarLabel: 'Find', tabBarIcon: icon('search') }} />
      <Tabs.Screen name="garage" options={{ title: 'My garage', tabBarLabel: 'Garage', tabBarIcon: icon('car-sport') }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: icon('chatbubbles'), tabBarBadge: unread }} />
      <Tabs.Screen name="directory" options={{ title: 'Services', tabBarLabel: 'Services', tabBarIcon: icon('construct') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('menu') }} />
    </Tabs>
  );
}
