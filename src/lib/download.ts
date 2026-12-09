import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { api, headers } from './api';

/**
 * Downloads a file the website only gives to signed-in people (logbook PDFs,
 * receipts) and opens the phone's share sheet so it can be saved, opened or sent.
 */
export async function downloadAndShare(pathOrUrl: string, fileName: string, mime = 'application/pdf'): Promise<void> {
  const url = /^https?:/i.test(pathOrUrl) ? pathOrUrl : api.url(pathOrUrl);
  const safe = fileName.replace(/[^A-Za-z0-9._-]+/g, '-');
  const dest = new File(Paths.cache, safe);
  let file: File;
  try {
    file = await File.downloadFileAsync(url, dest, { headers: headers(false), idempotent: true });
  } catch (e: any) {
    throw new Error(e?.message?.includes('404') ? 'That file is no longer available.' : 'Could not download the file. Please try again.');
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: fileName });
  }
}
