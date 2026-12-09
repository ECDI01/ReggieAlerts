// Hands a list item to its detail screen (some website lists have no single-item endpoint).
const store = new Map<string, any>();
export const cache = {
  set: (key: string, value: any) => store.set(key, value),
  get: <T = any>(key: string): T | undefined => store.get(key),
};
