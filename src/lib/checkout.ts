import * as WebBrowser from 'expo-web-browser';

/**
 * Opens a Stripe checkout page in an in-app browser. Card details are typed on Stripe's
 * page, never in the app. Resolves when the person closes the browser.
 */
export async function openCheckout(url: string) {
  await WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET, toolbarColor: '#0B0B0B', controlsColor: '#FFFFFF' });
}

export async function openWeb(url: string) {
  await WebBrowser.openBrowserAsync(url, { toolbarColor: '#0B0B0B', controlsColor: '#FFFFFF' });
}
