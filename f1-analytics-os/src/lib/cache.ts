// ============================================
// F1 ANALYTICS OS — HYBRID CACHE LAYER
// ============================================
// Two-tier caching: in-memory (fast) + Supabase (persistent).
// On Vercel cold start, data is recovered from Supabase.
// On warm request, served instantly from memory.

import { supabaseGet, supabaseSet, isSupabaseConfigured } from "./supabase";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const DEFAULT_TTL = 24 * 60 * 60 * 1000; // 24 hours

const inFlight = new Map<string, Promise<unknown>>();

export async function getOrFetch<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL,
): Promise<T> {
  const entry = store.get(key) as CacheEntry<T> | undefined;
  if (entry && Date.now() - entry.timestamp < entry.ttl) return entry.data;

  const pending = inFlight.get(key) as Promise<T> | undefined;
  if (pending) return pending;

  const load = async () => {
    const persisted = isSupabaseConfigured() ? await supabaseGet<T>(key) : null;
    if (persisted && Date.now() - persisted.timestamp < ttlMs) {
      store.set(key, { ...persisted, ttl: ttlMs });
      return persisted.data;
    }

    try {
      const data = await fetchFn();
      await setCache(key, data, ttlMs);
      return data;
    } catch (error) {
      if (entry) return entry.data;
      if (persisted) return persisted.data;
      throw error;
    }
  };

  const request = load();
  inFlight.set(key, request);
  try {
    return await request;
  } finally {
    inFlight.delete(key);
  }
}

/**
 * Directly set cache data (used by cron job).
 * Writes to both memory and Supabase.
 */
export async function setCache<T>(key: string, data: T, ttlMs: number = DEFAULT_TTL): Promise<void> {
  store.set(key, { data, timestamp: Date.now(), ttl: ttlMs });
  if (isSupabaseConfigured()) {
    await supabaseSet(key, data).catch(() => {});
  }
}

/**
 * Get cached data without fetching (returns undefined if miss).
 */
export function getCache<T>(key: string): T | undefined {
  const entry = store.get(key) as CacheEntry<T> | undefined;
  return entry?.data;
}

/**
 * Invalidate all in-memory cached entries.
 */
export function invalidateAll(): void {
  store.clear();
}

/**
 * Get cache metadata for debugging.
 */
export function getCacheStats(): { keys: string[]; entries: number; lastUpdated: string | null; persistent: boolean } {
  const keys = Array.from(store.keys());
  let oldest = Infinity;
  for (const [, entry] of store) {
    if (entry.timestamp < oldest) oldest = entry.timestamp;
  }
  return {
    keys,
    entries: store.size,
    lastUpdated: store.size > 0 ? new Date(oldest).toISOString() : null,
    persistent: isSupabaseConfigured(),
  };
}
