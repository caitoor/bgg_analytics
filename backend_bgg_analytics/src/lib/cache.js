import { db } from "./database.js";

/**
 * Cache manager for handling key-value storage with TTL
 */
export class CacheManager {
    /**
     * Get a value from the cache
     * @param {string} key - Cache key
     * @returns {any|null} Cached value or null if not found/expired
     */
    get(key) {
        const row = db
            .prepare("SELECT key, value_json, updated_at_ms, ttl_ms FROM cache WHERE key = ?")
            .get(key);

        if (!row) return null;

        const now = Date.now();
        const expired = row.updated_at_ms + row.ttl_ms < now;
        if (expired) return null;

        try {
            return JSON.parse(row.value_json);
        } catch {
            return null;
        }
    }

    /**
     * Set a value in the cache with TTL
     * @param {string} key - Cache key
     * @param {any} value - Value to cache
     * @param {number} ttlMs - Time to live in milliseconds
     */
    set(key, value, ttlMs) {
        const stmt = db.prepare(`
            INSERT INTO cache (key, value_json, updated_at_ms, ttl_ms)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET
                value_json=excluded.value_json,
                updated_at_ms=excluded.updated_at_ms,
                ttl_ms=excluded.ttl_ms
        `);

        stmt.run(key, JSON.stringify(value), Date.now(), ttlMs);
    }

    /**
     * Get a value from cache or compute and set if not found
     * @param {string} key - Cache key
     * @param {number} ttlMs - Time to live in milliseconds
     * @param {Function} computeFn - Function to compute value if not cached
     * @returns {Object} Object with value and hit status
     */
    getOrSet(key, ttlMs, computeFn) {
        const cached = this.get(key);
        if (cached !== null) return { value: cached, hit: true };

        const value = computeFn();
        this.set(key, value, ttlMs);
        return { value, hit: false };
    }

    /**
     * Delete a value from the cache
     * @param {string} key - Cache key
     */
    delete(key) {
        const stmt = db.prepare("DELETE FROM cache WHERE key = ?");
        stmt.run(key);
    }

    /**
     * Clear all cached values
     */
    clear() {
        const stmt = db.prepare("DELETE FROM cache");
        stmt.run();
    }

    /**
     * Clear expired cache entries
     */
    clearExpired() {
        const now = Date.now();
        const stmt = db.prepare("DELETE FROM cache WHERE updated_at_ms + ttl_ms < ?");
        const result = stmt.run(now);
        return result.changes;
    }
}

// Export singleton instance
export const cacheManager = new CacheManager();

// Export functions for backward compatibility
export function cacheGet(key) {
    return cacheManager.get(key);
}

export function cacheSet(key, value, ttlMs) {
    return cacheManager.set(key, value, ttlMs);
}

export function cacheGetOrSet(key, ttlMs, computeFn) {
    return cacheManager.getOrSet(key, ttlMs, computeFn);
}
