import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';

/**
 * Google AdMob. Reggie only asks for non-personalised ads (no tracking), so the app never shows
 * Apple's "Allow tracking?" prompt. Google's consent form appears only where the law needs it (e.g. UK/EU).
 */
let started: Promise<boolean> | null = null;

export function startAds(): Promise<boolean> {
  if (!started) {
    started = (async () => {
      try {
        const c = await AdsConsent.gatherConsent();
        if (!c.canRequestAds) return false;
      } catch {
        // No consent form available (e.g. offline): carry on; non-personalised ads only.
      }
      try {
        await mobileAds().initialize();
        return true;
      } catch {
        return false;
      }
    })();
  }
  return started;
}
