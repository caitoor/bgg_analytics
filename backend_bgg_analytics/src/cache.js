import { db } from "./db.js";

export function cacheGet(key) {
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

export function cacheSet(key, value, ttlMs) {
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

export function cacheGetOrSet(key, ttlMs, computeFn) {
    const cached = cacheGet(key);
    if (cached !== null) return { value: cached, hit: true };

    const value = computeFn();
    cacheSet(key, value, ttlMs);
    return { value, hit: false };
}
