import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Linking, Text, View } from 'react-native';
import { Button, Loading, Notice } from '../components/ui';
import { APP_VERSION, versionLessThan } from '../lib/api';
import { AuthProvider, useAuth } from '../lib/auth';
import { openPage } from '../lib/links';
import { setUpChannels } from '../lib/push';
import { BottomNav, useOnTabScreen } from '../components/BottomNav';
import { refreshPush, watchPushToken } from '../lib/push';
import { HeaderLeft, HeaderTitle } from '../components/HeaderTitle';
import { colors, space } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Opens the right screen when someone taps a notification. */
function openFromNotification(data: any) {
  const tag = String(data?.tag ?? '');
  const url = String(data?.url ?? '');
  const t = url.match(/[?&]t=(\d+)/);
  const go = (f: string) => router.push({ pathname: '/(tabs)/messages', params: { f } });
  if (/^msg|^message/.test(tag) || /f=cars/.test(url)) go('cars');
  else if (/^sale/.test(tag) || /f=sales/.test(url)) {
    if (t) router.push({ pathname: '/sales/thread/[id]', params: { id: t[1] } });
    else go('sales');
  } else if (/^enquiry/.test(tag) || /f=enquiries/.test(url)) go('enquiries');
  else if (/^team/.test(tag) || /f=team/.test(url)) go('team');
  else if (/^sighting|^stolen/.test(tag)) router.push('/stolen');
  else if (/^log-|^rem-/.test(tag)) router.push('/(tabs)/garage');
  else if (/^access|^review/.test(tag)) router.push('/business/logbooks');
  else if (/^staff|^todo/.test(tag) && url) openPage(url);
  else if (url) openPage(url);
}

function Gate() {
  const { ready, config, configError, reloadConfig, user } = useAuth();
  const onTab = useOnTabScreen();
  const signedIn = !!user;

  // Keep this phone's notification token up to date while signed in.
  useEffect(() => {
    if (!signedIn) return;
    refreshPush().catch(() => {});
    const sub = watchPushToken();
    return () => sub.remove();
  }, [signedIn]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    setUpChannels().catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener((r) =>
      openFromNotification(r.notification.request.content.data),
    );
    // App opened from a notification while closed.
    const last = Notifications.getLastNotificationResponse();
    if (last) setTimeout(() => openFromNotification(last.notification.request.content.data), 600);
    return () => sub.remove();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.charcoal, justifyContent: 'center' }}>
        <Loading />
      </View>
    );
  }

  if (!config && configError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page, justifyContent: 'center', padding: space.xl }}>
        <Notice text={configError} onRetry={reloadConfig} />
      </View>
    );
  }

  const min = config?.min_app_version;
  if (min && versionLessThan(APP_VERSION, String(min))) {
    const store = config?.store_url ?? config?.android_store_url ?? 'market://details?id=com.reggiealerts.app';
    return (
      <View style={{ flex: 1, backgroundColor: colors.charcoal, justifyContent: 'center', padding: space.xl }}>
        <Text style={{ color: colors.white, fontSize: 24, fontWeight: '800', marginBottom: space.md }}>Time to update Reggie Alerts</Text>
        <Text style={{ color: '#CCCCCC', fontSize: 15, marginBottom: space.xl }}>
          This version of the app is too old to talk to the Reggie Alerts website. Please update to keep going.
        </Text>
        <Button title="Update the app" onPress={() => Linking.openURL(store)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.charcoal }}>
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.charcoal },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        headerTitleAlign: 'center',
        headerTitle: (props: any) => <HeaderTitle tintColor={props.tintColor}>{props.children}</HeaderTitle>,
        headerLeft: (props: any) => <HeaderLeft canGoBack={!!props.canGoBack} tintColor={props.tintColor} />,
        contentStyle: { backgroundColor: colors.page },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in" options={{ title: 'Sign in', presentation: 'modal' }} />
      <Stack.Screen name="register" options={{ title: 'Create account', presentation: 'modal' }} />
      <Stack.Screen name="forgot" options={{ title: 'Reset password', presentation: 'modal' }} />
    </Stack>
    {/* The main screens draw this as their tab bar; every other screen gets it here. */}
    {onTab ? null : <BottomNav />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Gate />
    </AuthProvider>
  );
}
