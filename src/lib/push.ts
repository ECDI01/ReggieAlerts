import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from './api';
import { openWeb } from './checkout';

/**
 * Phone notifications. The website sends them straight to Google (Android) or Apple (iPhone),
 * using this phone's own token, so no Expo account is needed.
 */

// Show notifications while the app is open too.
if (Platform.OS !== 'web')
  Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

const ASKED_KEY = 'rg_push_asked';

async function channels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('alerts', {
    name: 'Stolen vehicle alerts',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 400, 200, 400],
    lightColor: '#D50000',
  });
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Messages, bookings and groups',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: '#D50000',
  });
}

async function sendToken() {
  const t = await Notifications.getDevicePushTokenAsync();
  const kind = Platform.OS === 'ios' ? 'apns' : 'fcm';
  await api.post('app/push', { push_token: `${kind}:${String(t.data)}` });
}

export type PushState = 'on' | 'off' | 'blocked' | 'unsupported';

/** Whether notifications are on for this phone (as far as the phone knows). */
export async function pushState(): Promise<PushState> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return (await SecureStore.getItemAsync('rg_push_off')) === '1' ? 'off' : 'on';
  return p.canAskAgain ? 'off' : 'blocked';
}

/** Asks permission (if needed) and tells the website this phone's token. */
export async function turnOnPush(): Promise<{ ok: boolean; reason?: string }> {
  if (Platform.OS === 'web' || !Device.isDevice) return { ok: false, reason: 'Notifications only work on a real phone.' };
  await SecureStore.setItemAsync(ASKED_KEY, '1');
  await channels();
  let p = await Notifications.getPermissionsAsync();
  if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
  if (!p.granted) return { ok: false, reason: 'Notifications are switched off for Reggie Alerts in your phone settings. Turn them on there, then try again.' };
  try {
    await sendToken();
    await SecureStore.deleteItemAsync('rg_push_off');
    return { ok: true };
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'Could not turn on notifications.' };
  }
}

export async function turnOffPush() {
  await api.post('app/push', { push_token: '' });
  await SecureStore.setItemAsync('rg_push_off', '1');
}

export async function testPush() {
  return api.post<{ message: string }>('app/push/test');
}

/** True if we haven't asked this person about notifications yet (so we can show a friendly prompt first). */
export async function shouldOfferPush() {
  if ((await pushState()) !== 'off') return false;
  return !(await SecureStore.getItemAsync(ASKED_KEY));
}

export async function markPushOffered() {
  await SecureStore.setItemAsync(ASKED_KEY, '1');
}

/** On start-up when signed in: if allowed, send the current token again (Google and Apple change them now and then). */
export async function refreshPush() {
  if ((await pushState()) !== 'on') return;
  await channels();
  await sendToken().catch(() => {});
}

export function watchPushToken() {
  if (Platform.OS === 'web') return { remove: () => {} };
  return Notifications.addPushTokenListener((t) => {
    pushState().then((s) => {
      if (s !== 'on') return;
      const kind = Platform.OS === 'ios' ? 'apns' : 'fcm';
      api.post('app/push', { push_token: `${kind}:${String(t.data)}` }).catch(() => {});
    });
  });
}

/** Works out which app screen a notification belongs to, from its tag and website link. */
export function routeFor(data: { url?: string; tag?: string }): { path: string; params?: Record<string, string> } | { web: string } {
  const tag = String(data.tag || '');
  const url = String(data.url || '');
  let q: URLSearchParams = new URLSearchParams();
  try {
    q = new URL(url).searchParams;
  } catch {
    // not a full link
  }
  const [kind, ...rest] = tag.split('-');
  const id = rest[rest.length - 1] || '';
  const f = q.get('f') || '';

  if (kind === 'bizthread' && id) return { path: '/messages/biz/[id]', params: { id } };
  if (kind === 'booking') return q.get('thread') ? { path: '/messages/biz/[id]', params: { id: q.get('thread')! } } : { path: '/(tabs)/messages' };
  if (kind === 'biz') return q.get('thread') ? { path: '/biz/thread/[id]', params: { id: q.get('thread')!, p: id } } : { path: '/biz' };
  if (kind === 'sponsor' && rest[0] === 'b') return { path: '/biz' };
  if (kind === 'review') return { path: '/biz' };
  if (kind === 'event' && id) return { path: '/event/[id]', params: { id } };
  if (kind === 'raffle' && id) return { path: '/raffle/[id]', params: { id } };
  if (kind === 'forum' && id && q.get('g')) return { path: '/post/[id]', params: { id, slug: q.get('g')! } };
  if ((kind === 'ginvite' || kind === 'forum' || kind === 'gmsg') && q.get('g') && !/^\d+$/.test(q.get('g')!)) return { path: '/group/[slug]', params: { slug: q.get('g')! } };
  // Group admin notifications link to the group dashboard (?g=<group id>).
  const gid = q.get('g') && /^\d+$/.test(q.get('g')!) ? q.get('g')! : '';
  if (gid && url.includes('group-dashboard')) {
    if (kind === 'raffleorder') return { path: '/gm/[gid]/raffles', params: { gid } };
    if (kind === 'sponsor') return { path: '/gm/[gid]/sponsors', params: { gid } };
    if (kind === 'gmsg') return { path: '/gm/[gid]/messages', params: { gid } };
    return { path: '/gm/[gid]', params: { gid } };
  }
  if (kind === 'team' || f === 'team') return { path: '/messages/team' };
  if (kind === 'enquiry' || f === 'enquiries') return { path: '/messages/enquiries' };
  if (f === 'cars' && q.get('open')) return { path: '/messages/car/[id]', params: { id: q.get('open')! } };
  if (f === 'sales' && q.get('t')) return { path: '/messages/sale/[id]', params: { id: q.get('t')! } };
  if (kind === 'stolen' || kind === 'rem' || kind === 'log' || kind === 'access' || kind === 'test') return { path: '/(tabs)/garage' };
  if (f || kind === 'sale') return { path: '/(tabs)/messages' };
  // Group admin, staff and other website-only pages open on the website.
  if (url) return { web: url };
  return { path: '/(tabs)/messages' };
}

export function openFromNotification(data: { url?: string; tag?: string }) {
  const r = routeFor(data);
  if ('web' in r) {
    openWeb(r.web).catch(() => {});
    return;
  }
  router.push({ pathname: r.path as any, params: r.params });
}

/** Opens the right screen when a notification is tapped, including one that started the app. */
export function watchTaps() {
  if (Platform.OS === 'web') return { remove: () => {} };
  Notifications.getLastNotificationResponseAsync()
    .then((last) => {
      if (!last) return;
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
      setTimeout(() => openFromNotification((last.notification.request.content.data || {}) as any), 300);
    })
    .catch(() => {});
  return Notifications.addNotificationResponseReceivedListener((res) => {
    openFromNotification((res.notification.request.content.data || {}) as any);
  });
}
