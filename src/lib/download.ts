import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { api, headers } from './api';

/**
 * Downloads a file the website only gives to signed-in people (logbook PDFs,
 * receipts) into the app's cache and returns it.
 */
export async function downloadToCache(pathOrUrl: string, fileName: string): Promise<File> {
  const url = /^https?:/i.test(pathOrUrl) ? pathOrUrl : api.url(pathOrUrl);
  const safe = fileName.replace(/[^A-Za-z0-9._-]+/g, '-');
  const dest = new File(Paths.cache, safe);
  try {
    return await File.downloadFileAsync(url, dest, { headers: headers(false), idempotent: true });
  } catch (e: any) {
    throw new Error(e?.message?.includes('404') ? 'That file is no longer available.' : 'Could not download the file. Please try again.');
  }
}

/**
 * Save a downloaded file where the person chooses.
 * Android: pick a folder (e.g. Downloads) and the file is saved there.
 * iPhone: the share sheet, where "Save to Files" saves it.
 * Returns true if it was saved straight into a folder.
 */
export async function saveFile(file: File, fileName: string, mime = 'application/pdf'): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const dir = await Directory.pickDirectoryAsync();
      const out = dir.createFile(fileName.replace(/\.pdf$/i, ''), mime);
      await out.write(await file.bytes());
      return true;
    } catch {
      // Cancelled or not allowed: fall back to the share sheet.
    }
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: fileName, UTI: mime === 'application/pdf' ? 'com.adobe.pdf' : undefined });
  }
  return false;
}

/** Download, then open the share sheet (used for receipt photos). */
export async function downloadAndShare(pathOrUrl: string, fileName: string, mime = 'application/pdf'): Promise<void> {
  const file = await downloadToCache(pathOrUrl, fileName);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: fileName });
  }
}
