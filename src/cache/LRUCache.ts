import { CacheEntry, LRUCache, CacheStats } from "../types";


export function createLRUCache<CacheValue>(maxSize = 100, ttlMs = 60000): LRUCache<CacheValue> {
    const store = new Map<string, CacheEntry<CacheValue>>();
    let hits = 0; // Increment on cache hit
    let misses = 0; // Increment on cache miss

    function cleanup(): void {
        const now = Date.now();
        for (const [key, entry] of store.entries()) {
            if (now > entry.expiresAt) store.delete(key);
        }
    }
    setInterval(cleanup, 10_000);

    function getFromCache(key: string): CacheValue | undefined {
        const entry = store.get(key);

        if (!entry || Date.now() > entry.expiresAt) {
            if (entry) store.delete(key);
            // Increment when key is missing or expired
            misses++;
            return undefined;
        }

        store.delete(key);
        store.set(key, entry);
        // Increment on successful cache hit
        hits++;
        return entry.value;
    }

    function setInCache(key: string, value: CacheValue): void {
        if (store.has(key)) {
            store.delete(key);
        } else if (store.size >= maxSize) {
            const oldestKey = store.keys().next().value;
            if (oldestKey !== undefined) store.delete(oldestKey);
        }
        store.set(key, { value, expiresAt: Date.now() + ttlMs });
    }

    function isCached(key: string): boolean {
        const entry = store.get(key);
        return !!entry && Date.now() <= entry.expiresAt;
    }

    function removeFromCache(key: string): void {
        store.delete(key);
    }

    function clearCache(): void {
        store.clear();
    }

    function getCacheStats(): CacheStats {
        return { hits, misses, size: store.size };
    }

    return { getFromCache, setInCache, isCached, removeFromCache, clearCache, getCacheStats };
}