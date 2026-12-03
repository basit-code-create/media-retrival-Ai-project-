// Backend/config/cacheClient.js
//
// Cache Redis client for a SINGLE remote Upstash DB (free plan).
//
// - Same Upstash DB as BullMQ is fine: keys are separated by prefix
//   ("cache:" here, "bull:" for BullMQ).
// - Tuned for HIGH LATENCY (server far from Upstash region):
//   generous command timeout, no INFO ready-check round trip.

import Redis from "ioredis";

export const CACHE_PREFIX = "cache:";

let cacheClient = null;

const parseCacheUrl = (url) => {
  const parsed = new URL(url);

  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 6379,
    username: decodeURIComponent(parsed.username || "default"),
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: 0,
    ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
  };
};

const getCacheConnectionOptions = () => {
  // Falls back to REDIS_URL so one Upstash DB is enough.
  const url = process.env.REDIS_CACHE_URL || process.env.REDIS_URL;

  if (url) {
    return parseCacheUrl(url);
  }

  return {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: 0,
    ...(process.env.REDIS_TLS === "true" ? { tls: {} } : {}),
  };
};

export const getCacheClient = () => {
  if (cacheClient) return cacheClient;

  if (process.env.CACHE_ENABLED === "false") {
    console.warn("[Cache] CACHE_ENABLED=false — Redis disabled (RAM cache only).");
    return null;
  }

  if (
    process.env.VERCEL === "1" &&
    !process.env.REDIS_CACHE_URL &&
    !process.env.REDIS_URL &&
    !process.env.REDIS_HOST
  ) {
    console.warn("[Cache] No Redis configured on Vercel — using RAM cache only.");
    return null;
  }

  const options = getCacheConnectionOptions();

  cacheClient = new Redis({
    ...options,

    keyPrefix: CACHE_PREFIX,

    maxRetriesPerRequest: 1,

    // Remote Upstash: RTT can be 200–500ms. 1s was too tight.
    commandTimeout: Number(process.env.CACHE_COMMAND_TIMEOUT_MS) || 3000,
    connectTimeout: 15000,

    // Fail fast while disconnected (utils/cache.js treats it as a miss).
    enableOfflineQueue: false,

    // Skip the INFO round trip → client becomes "ready" right after connect.
    enableReadyCheck: false,

    keepAlive: 10000,
    lazyConnect: false,

    retryStrategy: (times) =>
      Math.min(times * 300, 5000) + Math.floor(Math.random() * 200),

    reconnectOnError: (err) => err.message.includes("READONLY"),
  });

  cacheClient.on("connect", () => {
    console.log(`[Cache] Upstash connected (host=${options.host})`);
  });

  cacheClient.on("ready", () => {
    console.log("[Cache] Upstash ready");
  });

  cacheClient.on("error", (err) => {
    console.error("[Cache] Upstash error:", err.message);
  });

  cacheClient.on("close", () => {
    console.warn("[Cache] Upstash connection closed");
  });

  return cacheClient;
};

export const closeCacheClient = async () => {
  if (cacheClient) {
    try {
      await cacheClient.quit();
      console.log("[Cache] Upstash client closed");
    } catch (err) {
      console.error("[Cache] Error during close:", err.message);
    } finally {
      cacheClient = null;
    }
  }
};

export const cacheHealthCheck = async () => {
  try {
    const client = getCacheClient();
    if (!client) return { ok: false, reason: "disabled" };

    const pong = await client.ping();
    return { ok: pong === "PONG" };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
};