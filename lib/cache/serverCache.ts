export interface CacheRecord<T> {
  value: T;
  cachedAt: number;
  expiresAt: number;
  source: string;
}

export interface CacheLookup<T> {
  hit: boolean;
  isStale: boolean;
  value: T | null;
  cachedAt: number | null;
  expiresAt: number | null;
  source: string | null;
}

const cacheStore = new Map<string, CacheRecord<unknown>>();
const MAX_CACHE_ENTRIES = 500;

export function getCachedValue<T>(
  key: string,
  allowStale = true
): CacheLookup<T> {
  const record = cacheStore.get(key) as CacheRecord<T> | undefined;
  if (!record) {
    return {
      hit: false,
      isStale: false,
      value: null,
      cachedAt: null,
      expiresAt: null,
      source: null,
    };
  }

  const now = Date.now();
  const isExpired = now > record.expiresAt;
  if (isExpired && !allowStale) {
    return {
      hit: false,
      isStale: true,
      value: null,
      cachedAt: record.cachedAt,
      expiresAt: record.expiresAt,
      source: record.source,
    };
  }

  return {
    hit: true,
    isStale: isExpired,
    value: record.value,
    cachedAt: record.cachedAt,
    expiresAt: record.expiresAt,
    source: record.source,
  };
}

export function setCachedValue<T>(
  key: string,
  value: T,
  ttlMs: number,
  source: string
): CacheRecord<T> {
  if (cacheStore.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey) cacheStore.delete(oldestKey);
  }
  const now = Date.now();
  const record: CacheRecord<T> = {
    value,
    cachedAt: now,
    expiresAt: now + ttlMs,
    source,
  };
  cacheStore.set(key, record);
  return record;
}

export function clearServerCache(): void {
  cacheStore.clear();
}
