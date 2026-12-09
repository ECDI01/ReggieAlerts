import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Where the website API lives. Change it in app.json -> expo.extra.apiBase.
export const API_BASE: string =
  (Constants.expoConfig?.extra as { apiBase?: string } | undefined)?.apiBase ??
  'https://reggiealerts.com.au/wp-json/reggie/v1/';

export const APP_VERSION: string = Constants.expoConfig?.version ?? '1.0.0';

const TOKEN_KEY = 'reggie_token';
let memoryToken: string | null = null;

export async function loadToken(): Promise<string | null> {
  try {
    memoryToken = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    memoryToken = null;
  }
  return memoryToken;
}

export async function saveToken(token: string | null): Promise<void> {
  memoryToken = token;
  try {
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Storage can fail on some emulators; the token still works for this session.
  }
}

export function currentToken(): string | null {
  return memoryToken;
}

/** An error from the website, with a plain-English message that can be shown as-is. */
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code = 'error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Called when the site says the token is no longer valid (401).
let onSignedOut: (() => void) | null = null;
export function setSignedOutHandler(fn: (() => void) | null) {
  onSignedOut = fn;
}

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query): string {
  const clean = path.replace(/^\/+/, '');
  let url = API_BASE.replace(/\/?$/, '/') + clean;
  if (query) {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === '') continue;
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
    if (parts.length) url += (url.includes('?') ? '&' : '?') + parts.join('&');
  }
  return url;
}

export function headers(json: boolean): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/json',
    'X-Reggie-App': '1',
    'X-Reggie-App-Version': APP_VERSION,
    'X-Reggie-Platform': Platform.OS,
  };
  if (json) h['Content-Type'] = 'application/json';
  if (memoryToken) {
    h.Authorization = `Bearer ${memoryToken}`;
    h['X-Reggie-Token'] = memoryToken;
  }
  return h;
}

async function handle<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message =
      (data && typeof data.message === 'string' && data.message) ||
      (res.status >= 500
        ? 'The Reggie website had a problem. Please try again shortly.'
        : 'Something went wrong. Please try again.');
    if (res.status === 401 && memoryToken) {
      await saveToken(null);
      onSignedOut?.();
    }
    throw new ApiError(message, res.status, data?.code ?? 'error');
  }
  if (data === null && text) {
    throw new ApiError('The website sent an answer the app could not read.', res.status, 'bad_json');
  }
  return data as T;
}

async function send<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers: headers(body !== undefined),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'omit',
    });
  } catch {
    throw new ApiError('No connection. Check your internet and try again.', 0, 'offline');
  }
  return handle<T>(res);
}

export const api = {
  get: <T = any>(path: string, query?: Query) => send<T>('GET', path, undefined, query),
  post: <T = any>(path: string, body: unknown = {}) => send<T>('POST', path, body),
  del: <T = any>(path: string) => send<T>('DELETE', path),

  /**
   * Send a form with photos or files (multipart/form-data).
   * fields: plain values; an array value is sent as name[] for each item.
   * files: [fieldName, file] pairs. Use "files[]" or "photos[]" for several.
   */
  async form<T = any>(
    path: string,
    fields: Record<string, string | number | boolean | string[] | undefined | null> = {},
    files: [string, { uri: string; name?: string; type?: string }][] = [],
  ): Promise<T> {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v)) v.forEach((x) => form.append(`${k}[]`, String(x)));
      else form.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
    }
    for (const [name, file] of files) {
      const fname = file.name ?? file.uri.split('/').pop() ?? 'upload.jpg';
      form.append(name, { uri: file.uri, name: fname, type: file.type ?? 'image/jpeg' } as any);
    }
    let res: Response;
    try {
      res = await fetch(buildUrl(path), { method: 'POST', headers: headers(false), body: form, credentials: 'omit' });
    } catch {
      throw new ApiError('No connection. Check your internet and try again.', 0, 'offline');
    }
    return handle<T>(res);
  },

  /** A full URL for links the app opens in the browser (e.g. logbook PDF). */
  url: (path: string, query?: Query) => buildUrl(path, query),
};

export function errorText(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Something went wrong. Please try again.';
}

/** Compares "1.2.10" style versions. Returns true if a < b. */
export function versionLessThan(a: string, b: string): boolean {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x !== y) return x < y;
  }
  return false;
}
