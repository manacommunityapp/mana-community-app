/**
 * Lightweight in-memory TTL + in-flight deduplication cache for read-mostly sports metadata.
 */
export function createTtlResourceCache<T>(fetcher: () => Promise<T>, ttlMs = 5 * 60 * 1000) {
  let cached: { value: T; expiresAt: number } | null = null;
  let inFlight: Promise<T> | null = null;

  return {
    async get(forceRefresh = false): Promise<T> {
      const now = Date.now();
      if (!forceRefresh && cached && now < cached.expiresAt) {
        return cached.value;
      }
      if (!forceRefresh && inFlight) {
        return inFlight;
      }
      const req = fetcher()
        .then((value) => {
          cached = { value, expiresAt: Date.now() + ttlMs };
          return value;
        })
        .finally(() => {
          if (inFlight === req) {
            inFlight = null;
          }
        });
      inFlight = req;
      return req;
    },
    invalidate(): void {
      cached = null;
      inFlight = null;
    },
  };
}
