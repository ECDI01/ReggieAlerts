import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from './api';
import { colors } from './theme';

// Show notifications even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setUpChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('alerts', {
    name: 'Stolen vehicle alerts',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 400, 200, 400],
    lightColor: colors.magenta,
  });
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Messages and updates',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: colors.magenta,
  });
}

/**
 * Asks permission, gets this phone's notification token and sends it to the website.
 * Returns a plain-English reason if it couldn't.
 */
export async function turnOnPush(): Promise<{ ok: boolean; reason?: string }> {
  if (!Device.isDevice) return { ok: false, reason: 'Notifications only work on a real phone.' };
  await setUpChannels();
  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted) {
    const asked = await Notifications.requestPermissionsAsync();
    granted = asked.granted;
  }
  if (!granted) return { ok: false, reason: 'Notifications are switched off for Reggie Alerts in your phone settings.' };

  // This phone's own token: Firebase on Android, Apple on iPhone. The website
  // sends notifications straight to Google or Apple (no Expo account needed).
  try {
    const t = await Notifications.getDevicePushTokenAsync();
    const kind = Platform.OS === 'ios' ? 'apns' : 'fcm';
    await api.post('app/push', { push_token: `${kind}:${String(t.data)}` });
    return { ok: true };
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'Could not turn on notifications.' };
  }
}

/** Keep the website up to date if the phone's token changes (Google and Apple rotate them now and then). */
export function watchPushToken() {
  return Notifications.addPushTokenListener((t) => {
    const kind = Platform.OS === 'ios' ? 'apns' : 'fcm';
    api.post('app/push', { push_token: `${kind}:${String(t.data)}` }).catch(() => {});
  });
}

export async function turnOffPush() {
  await api.post('app/push', { push_token: '' });
}

/** On app start (signed in): if notifications are already allowed, send the current token again. */
export async function refreshPush() {
  if (!Device.isDevice) return;
  const p = await Notifications.getPermissionsAsync();
  if (!p.granted) return;
  await setUpChannels();
  const t = await Notifications.getDevicePushTokenAsync();
  const kind = Platform.OS === 'ios' ? 'apns' : 'fcm';
  await api.post('app/push', { push_token: `${kind}:${String(t.data)}` });
}
