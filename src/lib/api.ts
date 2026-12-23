import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** The website API (app.json -> expo.extra.apiBase). */
export const API_BASE: string =
  (Constants.expoConfig?.extra as { apiBase?: string } | undefined)?.apiBase ??
  'https://reggiealerts.com.au/wp-json/reggie/v1/';

export const APP_VERSION: string = Constants.expoConfig?.version ?? '2.0.0';

const TOKEN_KEY = 'reggie_token';
let token: string | null = null;

export async function loadToken() {
  try {
    token = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    token = null;
  }
  return token;
}

export async function saveToken(t: string | null) {
  token = t;
  try {
    if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Some emulators can't store secrets. The token still works until the app closes.
  }
}

export function hasToken() {
  return !!token;
}

/** A problem reported by the website. message is plain English, safe to show. */
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code = 'error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let onSignedOut: (() => void) | null = null;
export function whenSignedOut(fn: (() => void) | null) {
  onSignedOut = fn;
}

type Query = Record<string, string | number | boolean | undefined | null>;

export function apiUrl(path: string, query?: Query) {
  let url = API_BASE.replace(/\/?$/, '/') + path.replace(/^\/+/, '');
  if (query) {
    const parts = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    if (parts.length) url += (url.includes('?') ? '&' : '?') + parts.join('&');
  }
  return url;
}

export function apiHeaders(json: boolean): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/json',
    'X-Reggie-App': '1',
    'X-Reggie-App-Version': APP_VERSION,
    'X-Reggie-Platform': Platform.OS,
  };
  if (json) h['Content-Type'] = 'application/json';
  if (token) {
    h.Authorization = `Bearer ${token}`;
    h['X-Reggie-Token'] = token;
  }
  return h;
}

async function read<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const msg =
      (data && typeof data.message === 'string' && data.message) ||
      (res.status >= 500 ? 'The Reggie website had a problem. Please try again shortly.' : 'Something went wrong. Please try again.');
    if (res.status === 401 && token) {
      await saveToken(null);
      onSignedOut?.();
    }
    throw new ApiError(msg, res.status, data?.code ?? 'error');
  }
  if (data === null && text) throw new ApiError('The website sent an answer the app could not read.', res.status, 'bad_json');
  return data as T;
}

async function go<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path, query), {
      method,
      headers: apiHeaders(body !== undefined),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'omit',
    });
  } catch {
    throw new ApiError('No connection. Check your internet and try again.', 0, 'offline');
  }
  return read<T>(res);
}

export type Upload = { uri: string; name?: string; type?: string };

export const api = {
  get: <T = any>(path: string, query?: Query) => go<T>('GET', path, undefined, query),
  post: <T = any>(path: string, body: unknown = {}) => go<T>('POST', path, body),
  del: <T = any>(path: string) => go<T>('DELETE', path),

  /** multipart/form-data with files. An array value is sent as name[] once per item. */
  async form<T = any>(path: string, fields: Record<string, unknown> = {}, files: [string, Upload][] = []): Promise<T> {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v)) v.forEach((x) => form.append(`${k}[]`, String(x)));
      else form.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
    }
    for (const [name, f] of files) {
      const fname = f.name ?? f.uri.split('/').pop() ?? 'photo.jpg';
      form.append(name, { uri: f.uri, name: fname, type: f.type ?? 'image/jpeg' } as any);
    }
    let res: Response;
    try {
      res = await fetch(apiUrl(path), { method: 'POST', headers: apiHeaders(false), body: form, credentials: 'omit' });
    } catch {
      throw new ApiError('No connection. Check your internet and try again.', 0, 'offline');
    }
    return read<T>(res);
  },
};

export function errorText(e: unknown) {
  if (e instanceof Error) return e.message;
  return 'Something went wrong. Please try again.';
}

/** "1.2.10" < "1.10.0" */
export function olderThan(a: string, b: string) {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) < (pb[i] ?? 0);
  }
  return false;
}
