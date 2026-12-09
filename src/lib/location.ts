import * as Location from 'expo-location';

/** The phone's current position, or a plain-English reason it couldn't get one. */
export async function currentPosition(): Promise<{ lat: number; lng: number } | { error: string }> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return { error: 'Location is switched off for Reggie. Turn it on in your phone settings to share where you are.' };
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return { error: "Couldn't find your location. Try again outside or with location services on." };
  }
}
