import { pick } from './helpers';
import { openPage } from './links';

/**
 * After listing or claiming a business the website may send a Stripe
 * checkout link. Opens it so the person can add their card.
 * Returns true if a payment page was opened.
 */
export async function openCheckoutIfAny(res: any): Promise<boolean> {
  const url = pick(res, ['checkout_url', 'pay_url', 'payment_url', 'stripe_url']);
  if (!url) return false;
  await openPage(String(url));
  return true;
}
