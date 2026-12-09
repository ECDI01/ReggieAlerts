import * as WebBrowser from 'expo-web-browser';
import { colors } from './theme';

/** Opens a website page inside the app (terms, privacy, PDFs, etc.). */
export async function openPage(url?: string | null) {
  if (!url) return;
  await WebBrowser.openBrowserAsync(url, {
    toolbarColor: colors.charcoal,
    controlsColor: colors.magenta,
    secondaryToolbarColor: colors.charcoal,
  });
}

/** Finds a page link from app/config, e.g. pageLink(config, 'terms'). */
export function pageLink(config: any, key: string): string | null {
  const pages = config?.pages ?? config?.links ?? {};
  const v = pages?.[key];
  if (!v) return null;
  return typeof v === 'string' ? v : v.url ?? null;
}
