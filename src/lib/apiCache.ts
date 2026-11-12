/**
 * Simple in-memory API cache with TTL.
 * Prevents redundant network requests when navigating between pages.
 * Cache entries expire after ttlMs (default 30 seconds).
 */

interface CacheEntry<T> {
  data: T
  expiry: number
}

const cache = new Map<string, CacheEntry<any>>()

// Cache keys for dashboard data
export const DASHBOARD_CACHE_KEYS = {
  clients: "dashboard:clients",
  cases: "dashboard:cases",
  retrievals: "dashboard:retrievals",
  announcements: "dashboard:announcements",
} as const

/**
 * Get a cached value if it exists and hasn't expired.
 */
export function getCache<T>(key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiry) {
    cache.delete(key)
    return null
  }
  return entry.data
}

/**
 * Set a cached value with TTL in milliseconds.
 */
export function setCache<T>(key: string, data: T, ttlMs = 30000): void {
  cache.set(key, { data, expiry: Date.now() + ttlMs })
}

/**
 * Invalidate a specific cache key.
 */
export function invalidateCache(key: string): void {
  cache.delete(key)
}

/**
 * Invalidate all cache keys matching a prefix.
 */
export function invalidateCachePrefix(prefix: string): void {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key)
    }
  }
}

/**
 * Clear the entire cache.
 */
export function clearCache(): void {
  cache.clear()
}

/**
 * Wrap an async function with caching. If cached data exists and is fresh,
 * return it immediately; otherwise fetch, cache, and return.
 */
export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = 30000,
  options?: { forceRefresh?: boolean }
): Promise<T> {
  if (!options?.forceRefresh) {
    const cached = getCache<T>(key)
    if (cached !== null) return cached
  }

  const data = await fetcher()
  setCache(key, data, ttlMs)
  return data
}
