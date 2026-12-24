/** Google ads only run in the phone apps. */
export function startAds(): Promise<boolean> {
  return Promise.resolve(false);
}
