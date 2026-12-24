import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { ErrorBox, Loading, Note, Screen } from '../components/ui';
import { api, errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { C } from '../lib/theme';

// The web view's type file doesn't match this React version's types yet; the component itself works.
const WV = WebView as unknown as React.ComponentType<any>;

/**
 * The website's Owner Dashboard or Staff Dashboard, menu and all, inside the app (staff only).
 * The app asks for a one-time sign-in link (2 minutes, works once), so the app's own sign-in
 * is never handed to the web page.
 */
export default function Staff() {
  const { to } = useLocalSearchParams<{ to?: string }>();
  const { user } = useSession();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [canBack, setCanBack] = useState(false);
  const web = useRef<any>(null);
  const title = to === 'admin' ? 'Owner dashboard' : 'Staff dashboard';

  const open = useCallback(async () => {
    setError('');
    setUrl('');
    try {
      const r = await api.post<{ url: string }>('app/staff-link', { to: to === 'admin' ? 'admin' : 'staff' });
      setUrl(r.url);
    } catch (e) {
      setError(errorText(e));
    }
  }, [to]);

  useEffect(() => {
    if (user?.is_staff) open();
  }, [user?.is_staff, open]);

  // Android's back button goes back a page inside the dashboard first.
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

  if (!user?.is_staff)
    return (
      <Screen back title={title}>
        <Note>This is for Reggie Alerts staff only.</Note>
      </Screen>
    );

  return (
    <Screen back title={title} scroll={false} pad={false}>
      {error ? (
        <View style={{ padding: 16 }}>
          <ErrorBox message={error} onRetry={open} />
        </View>
      ) : !url ? (
        <Loading />
      ) : (
        <WV
          ref={web}
          source={{ uri: url }}
          originWhitelist={['https://*', 'http://*', 'tel:*', 'mailto:*']}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          setSupportMultipleWindows={false}
          pullToRefreshEnabled
          startInLoadingState
          renderLoading={() => <Loading />}
          onNavigationStateChange={(s: any) => setCanBack(!!s.canGoBack)}
          style={{ flex: 1, backgroundColor: C.page }}
        />
      )}
    </Screen>
  );
}
