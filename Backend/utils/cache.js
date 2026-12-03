// Backend/utils/cache.js
//
// Layers:  L1 (process RAM)  →  Redis (Upstash)  →  producer (DB / AI)
//
// Designed for a REMOTE, FREE Upstash DB:
//   • every Redis call costs 200–500ms latency AND counts toward the
//     monthly command limit → we minimise Redis calls aggressively.
//   • Upstash free plan has a ~1MB request size limit → big values
//     are never sent to Redis.
//   • Redis problems NEVER slow or break requests (circuit breaker).

import crypto from "crypto";
import { getCacheClient, CACHE_PREFIX } from "../config/cacheClient.js";

// ───────── limits ─────────
const MAX_REDIS_VALUE_CHARS = 900_000; // stay under Upstash 1MB request cap
const MAX_L1_VALUE_CHARS = 300_000; // don't hold huge payloads in RAM
const L1_MAX_ENTRIES = 300;
const VERSION_MEMO_MS = 5_000; // re-read a version from Redis at most every 5s

// ───────── circuit breaker ─────────
let failures = 0;
let openUntil = 0;
const FAIL_LIMIT = 5;
const OPEN_MS = 15_000;

const getClient = () => {
  if (Date.now() < openUntil) return null;
  const c = getCacheClient();
  return c && c.status === "ready" ? c : null;
};
const ok = () => {
  failures = 0;
};
const fail = (op, err) => {
  console.error(`[Cache] ${op} failed:`, err.message);
  if (++failures >= FAIL_LIMIT) {
    openUntil = Date.now() + OPEN_MS;
    failures = 0;
    console.warn(`[Cache] circuit OPEN for ${OPEN_MS / 1000}s — bypassing Redis`);
  }
};

// ───────── L1: tiny in-process LRU ─────────
const l1 = new Map();

const l1Get = (k) => {
  const e = l1.get(k);
  if (!e) return undefined;
  if (e.exp < Date.now()) {
    l1.delete(k);
    return undefined;
  }
  l1.delete(k);
  l1.set(k, e); // LRU bump
  return e.v;
};

const l1Set = (k, v, ttlMs) => {
  if (l1.size >= L1_MAX_ENTRIES) l1.delete(l1.keys().next().value);
  l1.set(k, { v, exp: Date.now() + ttlMs });
};

// ───────── key helpers ─────────
export const buildKey = (...parts) =>
  parts
    .filter((p) => p !== null && p !== undefined && p !== "")
    .map((p) => (typeof p === "string" ? p : JSON.stringify(p)))
    .join(":");

export const hashKey = (input) =>
  crypto.createHash("sha256").update(String(input)).digest("hex").slice(0, 32);

export const normalizeQuery = (q) =>
  String(q).toLowerCase().replace(/\s+/g, " ").trim();

const jitter = (ttl) =>
  Math.max(1, Math.round(ttl * (0.9 + Math.random() * 0.2)));

// ───────── raw Redis read (no L1) ─────────
const redisGetRaw = async (key) => {
  const c = getClient();
  if (!c) return { value: null, chars: 0 };

  try {
    const raw = await c.get(key);
    ok();

    if (raw === null || raw === undefined) return { value: null, chars: 0 };

    return { value: JSON.parse(raw), chars: raw.length };
  } catch (err) {
    if (err instanceof SyntaxError) {
      c.del(key).catch(() => {});
      return { value: null, chars: 0 };
    }
    fail("GET", err);
    return { value: null, chars: 0 };
  }
};

// ───────── public get/set ─────────

/**
 * memoryTtlSeconds > 0 → also check/populate the RAM layer.
 * Safe for versioned keys (a version bump makes old keys unreachable).
 */
export const cacheGet = async (key, memoryTtlSeconds = 0) => {
  // ── L1 (RAM) check ──────────────────────────────────────
  if (memoryTtlSeconds > 0) {
    const m = l1Get(key);
    if (m !== undefined) {
      console.log(`[Cache GET HIT:L1] ${key}`);   // ✅ ADDED
      return m;
    }
  }

  const { value, chars } = await redisGetRaw(key);

  // ── L2 (Redis) HIT / MISS ───────────────────────────────
  if (value !== null) {
    console.log(`[Cache GET HIT:L2] ${key}`);     // ✅ ADDED
  } else {
    console.log(`[Cache GET MISS] ${key}`);       // ✅ ADDED
  }

  if (value !== null && memoryTtlSeconds > 0 && chars <= MAX_L1_VALUE_CHARS) {
    l1Set(key, value, memoryTtlSeconds * 1000);
  }

  return value;
};

// Never rejects → safe to call WITHOUT await on the request path.
export const cacheSet = async (key, value, ttlSeconds, memoryTtlSeconds = 0) => {
  if (!(ttlSeconds > 0)) return false;

  let json;
  try {
    json = JSON.stringify(value);
  } catch {
    return false;
  }

  if (memoryTtlSeconds > 0 && json.length <= MAX_L1_VALUE_CHARS) {
    l1Set(key, value, memoryTtlSeconds * 1000);
  }

  const c = getClient();
  if (!c) return false;

  if (json.length > MAX_REDIS_VALUE_CHARS) {
    console.warn(
      `[Cache] "${key}" is ${json.length} chars — too large for Upstash free plan, RAM only.`,
    );
    return false;
  }

  try {
    await c.set(key, json, "EX", jitter(ttlSeconds));
    ok();
    return true;
  } catch (err) {
    fail("SET", err);
    return false;
  }
};

export const cacheDelete = async (key) => {
  l1.delete(key);

  const c = getClient();
  if (!c) return false;

  try {
    await c.del(key);
    ok();
    return true;
  } catch (err) {
    fail("DEL", err);
    return false;
  }
};

// Kept for compatibility. Avoid in hot paths (SCAN burns commands).
export const cacheDeleteByPattern = async (pattern) => {
  const c = getClient();
  if (!c) return 0;

  let cursor = "0";
  let deleted = 0;
  let i = 0;

  try {
    do {
      if (++i > 100) break;

      const [next, keys] = await c.scan(
        cursor,
        "MATCH",
        `${CACHE_PREFIX}${pattern}`,
        "COUNT",
        200,
      );

      cursor = next;

      if (keys.length) {
        await c.del(
          ...keys.map((k) =>
            k.startsWith(CACHE_PREFIX) ? k.slice(CACHE_PREFIX.length) : k,
          ),
        );
        deleted += keys.length;
      }
    } while (cursor !== "0");

    return deleted;
  } catch (err) {
    fail("SCAN", err);
    return 0;
  }
};

// ───────── version tokens (O(1), race-safe invalidation) ─────────
//
// getVersion():  RAM memo (5s)  →  Redis GET (only on memo miss)
// bumpVersion(): updates RAM immediately + Redis SET.
//
// Versions are increasing timestamps, and we always return
// max(local, redis) → even if Redis is down during a bump, this
// server never "goes back" to stale entries.

const versionMemo = new Map(); // ns → { v, exp }
const localBumps = new Map(); // ns → number (monotonic floor)

const prune = (m, max = 5000) => {
  if (m.size > max) m.delete(m.keys().next().value);
};

const maxVer = (a, b) => String(Math.max(Number(a) || 0, Number(b) || 0));

export const getVersion = async (ns) => {
  const floor = localBumps.get(ns) || 0;

  const memo = versionMemo.get(ns);
  if (memo && memo.exp > Date.now()) return maxVer(memo.v, floor);

  let remote = "0";
  const c = getClient();

  if (c) {
    try {
      remote = (await c.get(`ver:${ns}`)) || "0";
      ok();
      versionMemo.set(ns, { v: remote, exp: Date.now() + VERSION_MEMO_MS });
      prune(versionMemo);
    } catch (err) {
      fail("VER", err);
    }
  }

  return maxVer(remote, floor);
};

export const bumpVersion = async (ns) => {
  const next = Math.max(Date.now(), (localBumps.get(ns) || 0) + 1);

  localBumps.set(ns, next);
  prune(localBumps);

  versionMemo.set(ns, { v: String(next), exp: Date.now() + VERSION_MEMO_MS });
  prune(versionMemo);

  const c = getClient();
  if (!c) return;

  try {
    await c.set(`ver:${ns}`, String(next), "EX", 60 * 60 * 24 * 30);
    ok();
  } catch (err) {
    fail("BUMP", err);
  }
};

// ───────── withCache: L1 + Redis + single-flight + stale-while-revalidate ─────────
const inflight = new Map();

const produceAndStore = (key, ttlSeconds, producer, staleSeconds, memoryTtlSeconds) => {
  const existing = inflight.get(key);
  if (existing) return existing;

  const p = (async () => {
    const fresh = await producer();

    if (fresh !== undefined && fresh !== null) {
      const payload =
        staleSeconds > 0
          ? { __swr: true, d: fresh, f: Date.now() + ttlSeconds * 1000 }
          : fresh;

      cacheSet(key, payload, ttlSeconds + staleSeconds, 0); // not awaited

      if (memoryTtlSeconds > 0) l1Set(key, fresh, memoryTtlSeconds * 1000);
    }

    return fresh;
  })();

  inflight.set(key, p);
  p.finally(() => inflight.delete(key)).catch(() => {});

  return p;
};

export const withCache = async ({
  key,
  ttlSeconds,
  producer,
  memoryTtlSeconds = 0,
  staleSeconds = 0,
}) => {
  // ── L1 (RAM) HIT ────────────────────────────────────────
  if (memoryTtlSeconds > 0) {
    const m = l1Get(key);
    if (m !== undefined) {
      console.log(`[Cache HIT:L1] ${key}`);   // ✅ ADDED
      return { value: m, hit: true };
    }
  }

  const { value: raw } = await redisGetRaw(key);

  if (raw !== null) {
    if (staleSeconds > 0) {
      if (raw && raw.__swr === true) {
        if (Date.now() < raw.f) {
          console.log(`[Cache HIT:L2] ${key}`);   // ✅ ADDED
          return { value: raw.d, hit: true };
        }

        console.log(`[Cache STALE] ${key} — refreshing in background`);   // ✅ ADDED

        produceAndStore(key, ttlSeconds, producer, staleSeconds, memoryTtlSeconds).catch(
          (e) => console.error("[Cache] background refresh failed:", e.message),
        );

        return { value: raw.d, hit: true, stale: true };
      }
    } else {
      if (memoryTtlSeconds > 0) l1Set(key, raw, memoryTtlSeconds * 1000);
      console.log(`[Cache HIT:L2] ${key}`);   // ✅ ADDED
      return { value: raw, hit: true };
    }
  }

  console.log(`[Cache MISS] ${key}`);   // ✅ ADDED

  const value = await produceAndStore(
    key,
    ttlSeconds,
    producer,
    staleSeconds,
    memoryTtlSeconds,
  );

  return { value, hit: false };
};

// ───────── invalidators ─────────
export const ADMIN_APPS_KEY = "hubspot:applications:all";

export const invalidateUserMedia = (userId) =>
  userId ? bumpVersion(`media:${userId}`) : undefined;

export const invalidateUser = (userId) =>
  userId ? cacheDelete(`user:${userId}`) : undefined;

export const invalidateAdminApplications = () => cacheDelete(ADMIN_APPS_KEY);