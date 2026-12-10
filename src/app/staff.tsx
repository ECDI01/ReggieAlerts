import { Stack, router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Button, Loading, Notice } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useAuth } from '../lib/auth';
import { colors, space } from '../lib/theme';

// The web view's type file doesn't match this React version's types yet; the component itself works.
const WV = WebView as unknown as React.ComponentType<any>;

/**
 * Staff dashboard (admins and staff only): the website's Staff Dashboard, menu
 * and all its pages, inside the app. The app gets a one-time sign-in link
 * (2 minutes, works once) so the app's own sign-in is never shared with the web page.
 */
export default function Staff() {
  const { user } = useAuth();
  const isStaff = !!(user?.staff || user?.is_staff);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canBack, setCanBack] = useState(false);
  const web = useRef<any>(null);

  const open = useCallback(async () => {
    setError(null);
    setUrl(null);
    try {
      const r = await api.post('app/staff-link');
      setUrl(String(r.url));
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    if (isStaff) open();
  }, [isStaff, open]);

  // Android back button goes back a page inside the dashboard first.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canBack && web.current) {
        web.current.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canBack]);

  if (!isStaff) {
    return (
      <View style={{ flex: 1, padding: space.lg, backgroundColor: colors.page }}>
        <Stack.Screen options={{ title: 'Staff dashboard' }} />
        <Notice text="The staff dashboard is for Reggie Alerts staff only." />
        <Button title="Back" kind="outline" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Stack.Screen options={{ title: 'Staff dashboard' }} />
      {error ? (
        <View style={{ padding: space.lg }}>
          <Notice text={error} onRetry={open} />
        </View>
      ) : !url ? (
        <Loading text="Opening the staff dashboard…" />
      ) : (
        <WV
          ref={web}
          source={{ uri: url }}
          originWhitelist={['https://*', 'http://*', 'tel:*', 'mailto:*']}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          allowFileAccess
          setSupportMultipleWindows={false}
          pullToRefreshEnabled
          startInLoadingState
          renderLoading={() => <Loading text="Loading…" />}
          onNavigationStateChange={(s: any) => setCanBack(!!s.canGoBack)}
          style={{ flex: 1 }}
        />
      )}
    </View>
  );
}
