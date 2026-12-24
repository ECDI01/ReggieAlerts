import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingScreen } from '../components/LoadingScreen';
import { Btn } from '../components/ui';
import { APP_VERSION, olderThan } from '../lib/api';
import { SessionProvider, useSession } from '../lib/session';
import { C, F } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const MIN_LOADING_MS = 3400;

function Gate() {
  const { ready, config, configError, reloadConfig } = useSession();
  const [shownLongEnough, setShown] = useState(false);

  useEffect(() => {
    // Swap the still splash for the animated loading page straight away.
    SplashScreen.hideAsync().catch(() => {});
    const t = setTimeout(() => setShown(true), MIN_LOADING_MS);
    return () => clearTimeout(t);
  }, []);

  if (!ready || !shownLongEnough) return <LoadingScreen />;
  if (!config) return <LoadingScreen error={configError || 'Could not reach Reggie Alerts.'} onRetry={reloadConfig} />;

  if (config.min_app_version && olderThan(APP_VERSION, config.min_app_version)) {
    return (
      <View style={{ flex: 1, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
        <Text style={{ color: C.white, fontSize: F.title, fontWeight: '900', textAlign: 'center' }}>Please update Reggie Alerts</Text>
        <Text style={{ color: '#BDBDBD', fontSize: F.body, textAlign: 'center' }}>
          This version ({APP_VERSION}) is too old. Update the app to keep using it.
        </Text>
        <Btn label="Get the update" onPress={() => Linking.openURL(config.pages?.app || 'https://reggiealerts.com.au/')} />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.page }, animation: 'slide_from_right' }} />;
}

export default function Root() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SessionProvider>
        <Gate />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
