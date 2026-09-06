/**
 * Tiny in-memory cache so the admin customer detail page renders instantly
 * after being opened from the admin list (and stays instant on back/forward).
 */
const store = new Map<string, unknown>();

export function writeCustomerCache(id: string, value: unknown) {
  store.set(id, value);
}

export function readCustomerCache<T>(id: string): T | null {
  return (store.get(id) as T | undefined) ?? null;
}
