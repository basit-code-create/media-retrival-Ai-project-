// Backend/Mcp/upload/tokenStore.js
//
// In-memory store for one-time upload tokens handed out by
// the MCP tool `create_upload_link`.
//
// Security model:
//   - 24-byte cryptographically-random hex token
//   - 15-minute TTL
//   - 5 uploads max per token
//   - Bound to the OAuth-authenticated userId that requested it
//   - Never logged in full by callers (use tokenPreview)

import crypto from "crypto";

export const TOKEN_TTL_MS = 15 * 60 * 1000;
export const MAX_UPLOADS_PER_TOKEN = 5;

const SWEEP_INTERVAL_MS = 5 * 60 * 1000;

/** @type {Map<string, { userId: string, uses: number, maxUses: number, expiresAt: number }>} */
const tokens = new Map();

/**
 * Issue a fresh one-time upload token bound to the given user.
 * Returns the raw token string. Caller builds the full URL.
 */
export const createUploadToken = (userId) => {
  if (!userId) {
    throw new Error("createUploadToken requires a userId.");
  }

  const token = crypto.randomBytes(24).toString("hex");

  tokens.set(token, {
    userId: String(userId),
    uses: 0,
    maxUses: MAX_UPLOADS_PER_TOKEN,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  });

  return token;
};

/**
 * Return the live entry for a token, or null if invalid /
 * expired / exhausted. Expired entries are purged on access.
 */
export const getLiveToken = (token) => {
  if (!token || typeof token !== "string") return null;

  const entry = tokens.get(token);
  if (!entry) return null;

  if (entry.expiresAt < Date.now()) {
    tokens.delete(token);
    return null;
  }

  if (entry.uses >= entry.maxUses) {
    return null;
  }

  return entry;
};

/**
 * Increment the usage counter on a token entry.
 * Callers should re-check entry.uses after this to handle
 * concurrent requests gracefully.
 */
export const consumeUpload = (entry) => {
  if (!entry) return;
  entry.uses += 1;
};

/**
 * Short, safe token preview for logs — never the full token.
 */
export const tokenPreview = (token) =>
  typeof token === "string" ? token.slice(0, 6) + "…" : "—";

// Periodic sweep so the map never grows unbounded.
// .unref() keeps the timer from holding the process alive.
const sweepTimer = setInterval(() => {
  const now = Date.now();
  for (const [token, entry] of tokens.entries()) {
    if (entry.expiresAt < now) {
      tokens.delete(token);
    }
  }
}, SWEEP_INTERVAL_MS);

sweepTimer.unref();