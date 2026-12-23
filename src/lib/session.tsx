import * as Device from 'expo-device';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { api, loadToken, saveToken, whenSignedOut } from './api';
import type { Config, Me, User } from './types';

type Session = {
  ready: boolean;
  config: Config | null;
  configError: string;
  user: User | null;
  me: Me | null;
  signIn: (login: string, password: string) => Promise<void>;
  register: (f: { username: string; email: string; password: string; cf_token?: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<Me | null>;
  reloadConfig: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);

function deviceName() {
  return [Device.manufacturer, Device.modelName].filter(Boolean).join(' ') || Platform.OS;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [configError, setConfigError] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  const refreshMe = useCallback(async () => {
    try {
      const m = await api.get<Me>('me');
      setMe(m);
      setUser(m.user);
      return m;
    } catch {
      return null;
    }
  }, []);

  const reloadConfig = useCallback(async () => {
    try {
      setConfig(await api.get<Config>('app/config'));
      setConfigError('');
    } catch (e: any) {
      setConfigError(e?.message ?? 'Could not reach Reggie Alerts.');
    }
  }, []);

  useEffect(() => {
    whenSignedOut(() => {
      setUser(null);
      setMe(null);
    });
    (async () => {
      const [, t] = await Promise.all([reloadConfig(), loadToken()]);
      if (t) {
        try {
          const s = await api.get<{ user: User }>('app/session');
          setUser(s.user);
          await refreshMe();
        } catch {
          // Signed out by the website, or offline. Either way, carry on signed out.
        }
      }
      setReady(true);
    })();
    return () => whenSignedOut(null);
  }, [reloadConfig, refreshMe]);

  const signIn = useCallback(
    async (login: string, password: string) => {
      const r = await api.post<{ token: string; user: User }>('app/login', { login, password, device: deviceName(), platform: Platform.OS });
      await saveToken(r.token);
      setUser(r.user);
      await refreshMe();
    },
    [refreshMe],
  );

  const register = useCallback(
    async (f: { username: string; email: string; password: string; cf_token?: string }) => {
      const r = await api.post<{ token: string; user: User }>('app/register', { ...f, agree: 1, device: deviceName(), platform: Platform.OS });
      await saveToken(r.token);
      setUser(r.user);
      await refreshMe();
    },
    [refreshMe],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post('app/logout');
    } catch {
      // Already signed out on the website.
    }
    await saveToken(null);
    setUser(null);
    setMe(null);
  }, []);

  const value = useMemo(
    () => ({ ready, config, configError, user, me, signIn, register, signOut, refreshMe, reloadConfig }),
    [ready, config, configError, user, me, signIn, register, signOut, refreshMe, reloadConfig],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession must be inside SessionProvider');
  return s;
}
