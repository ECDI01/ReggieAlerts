import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';
import { apiHeaders, apiUrl, Upload } from './api';

/** Download a signed-in-only file (logbook PDF, receipt) and open the share sheet. */
export async function openPrivateFile(pathOrUrl: string, fileName: string, mime = 'application/pdf') {
  const url = /^https?:/i.test(pathOrUrl) ? pathOrUrl : apiUrl(pathOrUrl);
  const dest = new File(Paths.cache, fileName.replace(/[^A-Za-z0-9._-]+/g, '-'));
  let file: File;
  try {
    file = await File.downloadFileAsync(url, dest, { headers: apiHeaders(false), idempotent: true });
  } catch (e: any) {
    throw new Error(String(e?.message ?? '').includes('404') ? 'That file is no longer available.' : 'Could not download the file. Please try again.');
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: fileName, UTI: mime === 'application/pdf' ? 'com.adobe.pdf' : undefined });
  }
}

function fromAsset(a: ImagePicker.ImagePickerAsset): Upload {
  return { uri: a.uri, name: a.fileName ?? `photo-${Date.now()}.jpg`, type: a.mimeType ?? 'image/jpeg' };
}

/** Ask camera or photos, then return the chosen photo(s). */
export function pickPhotos(max = 1): Promise<Upload[]> {
  return new Promise((resolve) => {
    const library = async () => {
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        allowsMultipleSelection: max > 1,
        selectionLimit: max,
      });
      resolve(r.canceled ? [] : r.assets.slice(0, max).map(fromAsset));
    };
    const camera = async () => {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) {
        Alert.alert('Camera', 'Allow camera access in your phone settings to take a photo.');
        return resolve([]);
      }
      const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      resolve(r.canceled ? [] : r.assets.slice(0, 1).map(fromAsset));
    };
    Alert.alert('Add a photo', undefined, [
      { text: 'Take a photo', onPress: () => camera().catch(() => resolve([])) },
      { text: 'Choose from photos', onPress: () => library().catch(() => resolve([])) },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve([]) },
    ]);
  });
}

/** A photo or a PDF (receipts, rego renewal). */
export function pickPhotoOrPdf(): Promise<Upload | null> {
  return new Promise((resolve) => {
    const pdf = async () => {
      const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
      if (r.canceled || !r.assets?.length) return resolve(null);
      const a = r.assets[0];
      resolve({ uri: a.uri, name: a.name, type: a.mimeType ?? 'application/pdf' });
    };
    Alert.alert('Add a file', undefined, [
      { text: 'Take a photo', onPress: () => pickCamera().then(resolve) },
      { text: 'Choose a photo or PDF', onPress: () => pdf().catch(() => resolve(null)) },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
    ]);
  });
}

async function pickCamera(): Promise<Upload | null> {
  const p = await ImagePicker.requestCameraPermissionsAsync();
  if (!p.granted) return null;
  const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
  return r.canceled ? null : fromAsset(r.assets[0]);
}
