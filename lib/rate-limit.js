const store = globalThis.__secureDashRateLimit || new Map();
globalThis.__secureDashRateLimit = store;

export function allowRequest(key, max = 12, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const current = store.get(key);
  if (!current || current.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= max;
}
