import Constants from 'expo-constants';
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
 * Asks permission, gets this phone's Expo push token and sends it to the site.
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
  if (!granted) return { ok: false, reason: 'Notifications are switched off for Reggie in your phone settings.' };

  const projectId =
    (Constants.expoConfig?.extra as any)?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
  if (!projectId) {
    return { ok: false, reason: 'Notifications need the app to be built with Expo first (no project ID yet).' };
  }
  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.post('app/push', { push_token: token.data });
    return { ok: true };
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'Could not turn on notifications.' };
  }
}

export async function turnOffPush() {
  await api.post('app/push', { push_token: '' });
}
