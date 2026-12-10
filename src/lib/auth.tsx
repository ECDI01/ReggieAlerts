import * as Device from 'expo-device';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { api, currentToken, loadToken, saveToken, setSignedOutHandler } from './api';
import { applyTheme, colors } from './theme';

export type Config = Record<string, any>;
export type User = Record<string, any>;

type AuthState = {
  ready: boolean;
  config: Config | null;
  configError: string | null;
  user: User | null;
  me: Record<string, any> | null;
  signedIn: boolean;
  signIn: (login: string, password: string) => Promise<void>;
  register: (fields: { first_name: string; email: string; password: string; cf_token?: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
  reloadConfig: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

function deviceName(): string {
  return [Device.manufacturer, Device.modelName].filter(Boolean).join(' ') || `${Platform.OS} phone`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [me, setMe] = useState<Record<string, any> | null>(null);

  const lastConfig = useRef(0);
  const reloadConfig = useCallback(async () => {
    lastConfig.current = Date.now();
    try {
      const c = await api.get('app/config');
      applyTheme(c?.colours);
      setConfig(c);
      setConfigError(null);
    } catch (e: any) {
      setConfigError(e?.message ?? 'Could not reach Reggie.');
    }
  }, []);

  const refreshMe = useCallback(async () => {
    if (!currentToken()) return;
    try {
      const m = await api.get('me');
      setMe(m);
      if (m?.user) setUser(m.user);
    } catch {
      // A 401 is handled by the signed-out handler.
    }
  }, []);

  useEffect(() => {
    setSignedOutHandler(() => {
      setUser(null);
      setMe(null);
    });
    (async () => {
      await reloadConfig();
      const token = await loadToken();
      if (token) {
        try {
          const s = await api.get('app/session');
          setUser(s?.user ?? s);
          refreshMe();
        } catch (e: any) {
          if (e?.status === 401) await saveToken(null);
          // Offline: keep the token and try again later.
          else setUser({});
        }
      }
      setReady(true);
    })();
    return () => setSignedOutHandler(null);
  }, [reloadConfig, refreshMe]);

  // Coming back to the app re-reads the website's settings, so a theme
  // changed in the WordPress dashboard shows without restarting the app.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active' && Date.now() - lastConfig.current > 30000) reloadConfig();
    });
    return () => sub.remove();
  }, [reloadConfig]);

  const afterAuth = useCallback(
    async (res: any) => {
      if (!res?.token) throw new Error('The website did not send a sign-in token.');
      await saveToken(res.token);
      setUser(res.user ?? {});
      await refreshMe();
    },
    [refreshMe],
  );

  const signIn = useCallback(
    async (login: string, password: string) => {
      const res = await api.post('app/login', { login, password, device: deviceName(), platform: Platform.OS });
      await afterAuth(res);
    },
    [afterAuth],
  );

  const register = useCallback(
    async (fields: { first_name: string; email: string; password: string; cf_token?: string }) => {
      const res = await api.post('app/register', {
        ...fields,
        agree: 1,
        device: deviceName(),
        platform: Platform.OS,
      });
      await afterAuth(res);
    },
    [afterAuth],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post('app/logout');
    } catch {
      // Sign out locally even if the site can't be reached.
    }
    await saveToken(null);
    setUser(null);
    setMe(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      config,
      configError,
      user,
      me,
      signedIn: !!user,
      signIn,
      register,
      signOut,
      refreshMe,
      reloadConfig,
    }),
    [ready, config, configError, user, me, signIn, register, signOut, refreshMe, reloadConfig],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Brand colours, using the website's colours when app/config sends them. */
export function useBrand() {
  const { config } = useAuth();
  const c = config?.colours ?? config?.colors ?? {};
  return {
    magenta: c.accent ?? c.magenta ?? c.primary ?? colors.magenta,
    charcoal: c.dark ?? c.charcoal ?? c.secondary ?? colors.charcoal,
    name: config?.brand?.name ?? config?.brand ?? 'Reggie',
    logo: config?.logo ?? config?.brand?.logo ?? null,
  };
}
