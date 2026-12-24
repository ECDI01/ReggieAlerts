import { Linking, Platform } from 'react-native';
import {
  deepLinkToSubscriptions,
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  type Purchase,
} from 'expo-iap';
import { api, errorText } from './api';

/**
 * Business listing subscriptions through the App Store (iPhone) and Google Play (Android).
 *
 * The website tells the app which subscription a listing needs (`iap.product_id`) and
 * gives it a random ID for the listing (`iap.account`). That ID goes with the purchase
 * (Apple appAccountToken / Google obfuscatedAccountId) so the website can match every
 * purchase, renewal and refund to the right listing. The website checks each purchase
 * with Apple or Google before marking the listing paid; only then is it finished here.
 */

export type StoreInfo = {
  enabled?: boolean;
  product_id?: string;
  account?: string;
  can_subscribe?: boolean;
  subscribe_from?: string;
  store?: '' | 'apple' | 'google';
  state?: string;
  renews?: boolean;
  cancels_on?: string;
  by_card?: boolean;
  package?: string;
};

export const storeName = Platform.OS === 'ios' ? 'the App Store' : 'Google Play';
const storeKey = Platform.OS === 'ios' ? 'apple' : 'google';

let connected: Promise<boolean> | null = null;
function connect() {
  if (!connected) {
    connected = initConnection()
      .then(() => true)
      .catch(() => {
        connected = null;
        return false;
      });
  }
  return connected;
}

/** The price the store shows for a subscription (e.g. "$10.99"), or '' if it can't be found. */
export async function storePrice(productId: string): Promise<string> {
  if (!productId || !(await connect())) return '';
  try {
    const list: any[] = (await fetchProducts({ skus: [productId], type: 'subs' })) ?? [];
    const p = list.find((x) => x?.id === productId);
    return String(p?.displayPrice ?? '');
  } catch {
    return '';
  }
}

/** Send a purchase to the website to check; finish it in the store once the website accepts it. */
async function confirm(listingId: string | number, purchase: Purchase) {
  const token = purchase.purchaseToken;
  if (!token) throw new Error('The store didn’t send a receipt. Please try again.');
  const r = await api.post<any>(`my-business/${listingId}/store-purchase`, { store: storeKey, token });
  await finishTransaction({ purchase, isConsumable: false }).catch(() => {});
  return r;
}

/**
 * Buy the subscription for one listing. Resolves with the website's answer
 * ({ ok, message, iap }) or null if the person cancelled.
 */
export async function subscribe(listingId: string | number, info: StoreInfo): Promise<any | null> {
  const productId = String(info.product_id ?? '');
  const account = String(info.account ?? '');
  if (!productId || !account) throw new Error('This listing can’t be paid in the app yet.');
  if (!(await connect())) throw new Error(`Couldn’t reach ${storeName}. Check you’re signed in to it and online.`);

  const products: any[] = (await fetchProducts({ skus: [productId], type: 'subs' })) ?? [];
  const product = products.find((p) => p?.id === productId);
  if (!product) throw new Error(`This subscription isn’t available in ${storeName} yet. Please try again later.`);

  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      okSub.remove();
      errSub.remove();
      fn();
    };
    const okSub = purchaseUpdatedListener(async (purchase) => {
      if (purchase.productId !== productId) return;
      try {
        const r = await confirm(listingId, purchase);
        finish(() => resolve(r));
      } catch (e) {
        finish(() => reject(new Error(errorText(e))));
      }
    });
    const errSub = purchaseErrorListener((err: any) => {
      const code = String(err?.code ?? '');
      if (code.includes('cancel')) finish(() => resolve(null));
      else finish(() => reject(new Error(err?.message || 'The purchase didn’t go through.')));
    });

    const offers = (product.subscriptionOffers ?? [])
      .map((o: any) => o?.offerTokenAndroid)
      .filter(Boolean)
      .slice(0, 1)
      .map((offerToken: string) => ({ sku: productId, offerToken }));

    requestPurchase({
      type: 'subs',
      request: {
        apple: { sku: productId, appAccountToken: account },
        google: { skus: [productId], obfuscatedAccountId: account, subscriptionOffers: offers },
      },
    }).catch((e: any) => finish(() => reject(new Error(e?.message || 'The purchase didn’t start.'))));
  });
}

/**
 * Restore: send any subscriptions this phone's store account already holds to the
 * website again (e.g. after reinstalling the app). Returns how many were accepted.
 */
export async function restore(listingId: string | number, info: StoreInfo): Promise<number> {
  if (!(await connect())) throw new Error(`Couldn’t reach ${storeName}.`);
  const list: Purchase[] = (await getAvailablePurchases()) ?? [];
  let ok = 0;
  for (const p of list) {
    if (info.product_id && p.productId !== info.product_id && !String(p.productId).startsWith('listing_')) continue;
    try {
      await confirm(listingId, p);
      ok += 1;
    } catch {
      // Belongs to another listing or has expired.
    }
  }
  return ok;
}

/** Open the store's own subscription settings (change or cancel). */
export async function manageSubscription(info: StoreInfo) {
  try {
    await deepLinkToSubscriptions({ skuAndroid: info.product_id ?? undefined, packageNameAndroid: info.package ?? undefined });
  } catch {
    await Linking.openURL(
      Platform.OS === 'ios'
        ? 'https://apps.apple.com/account/subscriptions'
        : `https://play.google.com/store/account/subscriptions?package=${encodeURIComponent(info.package ?? '')}`,
    );
  }
}

export function closeStore() {
  connected = null;
  endConnection().catch(() => {});
}

/* ---------------------------------------------------------------------- */
/* Extra cars (a yearly subscription for each member, not a listing)      */
/* ---------------------------------------------------------------------- */

export type CarsInfo = {
  enabled?: boolean;
  account?: string;
  products?: { id: string; n: number; price: string }[];
  store?: '' | 'apple' | 'google';
  n?: number;
  product?: string;
  until?: string;
  renews?: boolean;
  package?: string;
};

/** Store prices for several subscriptions at once: { productId: "$5.49" }. */
export async function storePrices(ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (!ids.length || !(await connect())) return out;
  try {
    const list: any[] = (await fetchProducts({ skus: ids, type: 'subs' })) ?? [];
    for (const p of list) if (p?.id) out[String(p.id)] = String(p.displayPrice ?? '');
  } catch {
    // Prices just won't show.
  }
  return out;
}

async function confirmCars(purchase: Purchase) {
  const token = purchase.purchaseToken;
  if (!token) throw new Error('The store didn’t send a receipt. Please try again.');
  const r = await api.post<any>('me/store-purchase', { store: storeKey, token });
  await finishTransaction({ purchase, isConsumable: false }).catch(() => {});
  return r;
}

/** Buy (or switch to) the extra-cars subscription. Resolves with the website's answer, or null if cancelled. */
export async function buyCars(info: CarsInfo, productId: string): Promise<any | null> {
  const account = String(info.account ?? '');
  if (!productId || !account) throw new Error('Extra cars can’t be bought in the app yet.');
  if (!(await connect())) throw new Error(`Couldn’t reach ${storeName}. Check you’re signed in to it and online.`);
  const products: any[] = (await fetchProducts({ skus: [productId], type: 'subs' })) ?? [];
  const product = products.find((p) => p?.id === productId);
  if (!product) throw new Error(`This isn’t available in ${storeName} yet. Please try again later.`);

  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      okSub.remove();
      errSub.remove();
      fn();
    };
    const okSub = purchaseUpdatedListener(async (purchase) => {
      if (purchase.productId !== productId) return;
      try {
        finish(() => {});
        resolve(await confirmCars(purchase));
      } catch (e) {
        reject(new Error(errorText(e)));
      }
    });
    const errSub = purchaseErrorListener((err: any) => {
      const code = String(err?.code ?? '');
      if (code.includes('cancel')) finish(() => resolve(null));
      else finish(() => reject(new Error(err?.message || 'The purchase didn’t go through.')));
    });
    const offers = (product.subscriptionOffers ?? [])
      .map((o: any) => o?.offerTokenAndroid)
      .filter(Boolean)
      .slice(0, 1)
      .map((offerToken: string) => ({ sku: productId, offerToken }));
    requestPurchase({
      type: 'subs',
      request: {
        apple: { sku: productId, appAccountToken: account },
        google: { skus: [productId], obfuscatedAccountId: account, subscriptionOffers: offers },
      },
    }).catch((e: any) => finish(() => reject(new Error(e?.message || 'The purchase didn’t start.'))));
  });
}

/** Send extra-car subscriptions this phone's store account holds to the website again. */
export async function restoreCars(): Promise<number> {
  if (!(await connect())) throw new Error(`Couldn’t reach ${storeName}.`);
  const list: Purchase[] = (await getAvailablePurchases()) ?? [];
  let ok = 0;
  for (const p of list) {
    if (!String(p.productId).startsWith('extra_cars_')) continue;
    try {
      await confirmCars(p);
      ok += 1;
    } catch {
      // Belongs to another account or has expired.
    }
  }
  return ok;
}

export async function manageCars(info: CarsInfo) {
  return manageSubscription({ product_id: info.product, package: info.package });
}
