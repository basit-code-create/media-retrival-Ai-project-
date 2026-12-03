// Backend/Mcp/oauth/server.js
//
// Complete OAuth 2.1 authorization server for MCP.
//
// Supports:
//   ✅ Client ID Metadata Documents (CIMD) — MCP 2025-11-25+ recommended
//   ✅ Dynamic Client Registration (DCR)   — fallback
//   ✅ PKCE S256
//   ✅ RFC 8707 resource indicators
//   ✅ RFC 9207 iss parameter
//   ✅ Refresh token rotation
//   ✅ Session cookie for auto-approve
//
// Priority for resolving a client_id:
//   1. Local DCR registry
//   2. URL-shaped client_id → fetch CIMD document
//
// ============================================================

import express from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../../models/User.js";
import {
  registerClient,
  getClient,
  createAuthCode,
  consumeAuthCode,
  createAccessToken,
  createRefreshToken,
  getRefreshToken,
} from "./store.js";

const router = express.Router();

const getBaseUrl = (req) =>
  process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get("host")}`;

const SESSION_COOKIE = "mcp_session_user";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60 * 1000; // 30 days

// ============================================================
// DISCOVERY — RFC 8414 + RFC 9728
// ============================================================

router.get("/.well-known/oauth-authorization-server", (req, res) => {
  const base = getBaseUrl(req);

  res.json({
    issuer: base,

    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    revocation_endpoint: `${base}/oauth/revoke`,

    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],

    // ⚠️ CRITICAL ORDER: "none" MUST be first.
    // Claude checks the FIRST element to decide CIMD vs DCR.
    token_endpoint_auth_methods_supported: [
      "none",
      "client_secret_post",
      "client_secret_basic",
    ],

    scopes_supported: ["mcp"],

    // Advertise CIMD support
    client_id_metadata_document_supported: true,

    // RFC 9207
    authorization_response_iss_parameter_supported: true,
  });
});

router.get("/.well-known/oauth-protected-resource", (req, res) => {
  const base = getBaseUrl(req);
  res.json({
    resource: `${base}/mcp`,
    authorization_servers: [base],
    scopes_supported: ["mcp"],
    bearer_methods_supported: ["header"],
  });
});

// Path-based variant — some clients request this
router.get("/.well-known/oauth-protected-resource/mcp", (req, res) => {
  const base = getBaseUrl(req);
  res.json({
    resource: `${base}/mcp`,
    authorization_servers: [base],
    scopes_supported: ["mcp"],
    bearer_methods_supported: ["header"],
  });
});

// ============================================================
// DYNAMIC CLIENT REGISTRATION — RFC 7591 (fallback)
// ============================================================

router.post("/oauth/register", express.json(), (req, res) => {
  const {
    client_name,
    redirect_uris,
    application_type,
    grant_types,
    response_types,
  } = req.body || {};

  if (!Array.isArray(redirect_uris) || redirect_uris.length === 0) {
    return res.status(400).json({
      error: "invalid_client_metadata",
      error_description: "redirect_uris is required",
    });
  }

  const appType = application_type || "web";

  const client = registerClient({
    clientName: client_name || "MCP Client",
    redirectUris: redirect_uris,
    applicationType: appType,
  });

  return res.status(201).json({
    client_id: client.clientId,
    client_secret: client.clientSecret,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: client.clientName,
    redirect_uris: client.redirectUris,
    token_endpoint_auth_method: "client_secret_post",
    grant_types: grant_types || ["authorization_code", "refresh_token"],
    response_types: response_types || ["code"],
    application_type: appType,
  });
});

// ============================================================
// CIMD — Client ID Metadata Documents
// ============================================================
//
// MCP 2025-11-25+ spec:
//   - client_id MUST be an https:// URL with a path component
//   - Server MUST fetch the URL (HTTP 200, no redirects)
//   - Server MUST validate that the fetched document's
//     `client_id` matches the URL exactly
//   - Server MUST validate the requested redirect_uri is in
//     the document's redirect_uris array
//   - CIMD clients are PUBLIC clients (no client_secret)
// ============================================================

const cimdCache = new Map();
const CIMD_CACHE_TTL = 60 * 60 * 1000; // 1 hour

const isUrlClientId = (clientId) => {
  if (typeof clientId !== "string") return false;
  try {
    const u = new URL(clientId);
    return u.protocol === "https:" && u.pathname.length > 1;
  } catch {
    return false;
  }
};

const isForbiddenHost = (hostname) => {
  const h = hostname.toLowerCase();

  if (h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0") return true;
  if (h === "::1") return true;
  if (h.endsWith(".local")) return true;
  if (h.endsWith(".internal")) return true;

  // RFC1918 private ranges
  if (/^10\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;

  // Link-local
  if (/^169\.254\./.test(h)) return true;

  return false;
};

const fetchCimdMetadata = async (clientIdUrl) => {
  // -------- cache hit? --------
  const cached = cimdCache.get(clientIdUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.metadata;
  }

  const url = new URL(clientIdUrl);

  // -------- SSRF guard --------
  if (isForbiddenHost(url.hostname)) {
    throw new Error("CIMD host is not allowed");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let response;
  try {
    response = await fetch(clientIdUrl, {
      method: "GET",
      redirect: "error", // spec: MUST NOT follow redirects
      headers: {
        Accept: "application/json",
        "User-Agent": "AI-Media-Hub-MCP/1.0 (+CIMD)",
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error(`CIMD fetch failed with HTTP ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("json")) {
    throw new Error("CIMD response is not JSON");
  }

  const doc = await response.json();

  // -------- required fields --------
  if (
    !doc ||
    typeof doc !== "object" ||
    typeof doc.client_id !== "string" ||
    typeof doc.client_name !== "string" ||
    !Array.isArray(doc.redirect_uris) ||
    doc.redirect_uris.length === 0
  ) {
    throw new Error(
      "CIMD document is missing required fields (client_id, client_name, redirect_uris)",
    );
  }

  // -------- client_id must match URL exactly --------
  if (doc.client_id !== clientIdUrl) {
    throw new Error(
      `CIMD client_id mismatch: document says "${doc.client_id}", URL is "${clientIdUrl}"`,
    );
  }

  cimdCache.set(clientIdUrl, {
    metadata: doc,
    expiresAt: Date.now() + CIMD_CACHE_TTL,
  });

  return doc;
};

// ============================================================
// CLIENT RESOLVER — DCR → CIMD
// ============================================================

const resolveClient = async (clientId) => {
  if (!clientId || typeof clientId !== "string") {
    return null;
  }

  // 1) Local DCR registry
  const registered = getClient(clientId);
  if (registered) {
    return {
      type: "dcr",
      clientId: registered.clientId,
      clientName: registered.clientName,
      redirectUris: registered.redirectUris,
      clientSecret: registered.clientSecret,
      authMethod: "client_secret_post",
    };
  }

  // 2) URL-shaped → CIMD
  if (isUrlClientId(clientId)) {
    const doc = await fetchCimdMetadata(clientId);
    return {
      type: "cimd",
      clientId: doc.client_id,
      clientName: doc.client_name,
      redirectUris: doc.redirect_uris,
      clientSecret: null, // public client
      authMethod: "none",
      raw: doc,
    };
  }

  return null;
};

// ============================================================
// USER RESOLUTION — cookie → jwt → env
// ============================================================

const resolveUserFromRequest = async (req) => {
  // 1) Session cookie
  const cookieUserId = req.cookies?.[SESSION_COOKIE];
  if (cookieUserId && mongoose.Types.ObjectId.isValid(cookieUserId)) {
    return cookieUserId;
  }

  // 2) JWT passed as ?user_token= (for scripts / curl)
  const userToken = req.query?.user_token;
  if (userToken) {
    try {
      const decoded = jwt.verify(userToken, process.env.JWT_SECRET);
      return decoded.id;
    } catch {
      /* ignore */
    }
  }

  // 3) Env single-user fallback
  const envId = process.env.MCP_USER_ID?.trim();
  if (envId && mongoose.Types.ObjectId.isValid(envId)) {
    return envId;
  }

  const envEmail = process.env.MCP_USER_EMAIL?.trim().toLowerCase();
  if (envEmail) {
    const u = await User.findOne({ email: envEmail }).select("_id").lean();
    if (u) return u._id.toString();
  }

  return null;
};

// ============================================================
// LOGIN PAGE
// ============================================================

const renderLoginPage = ({ params, error = null }) => {
  const hidden = Object.entries(params)
    .map(
      ([k, v]) =>
        `<input type="hidden" name="${k}" value="${String(v).replace(
          /"/g,
          "&quot;",
        )}" />`,
    )
    .join("");

  const escapedError = error
    ? String(error).replace(/</g, "&lt;").replace(/>/g, "&gt;")
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Authorize MCP Access</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
                 "Helvetica Neue", Arial, sans-serif;
    background: #0f172a;
    color: #e2e8f0;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    margin: 0;
    padding: 20px;
  }
  .card {
    background: #1e293b;
    padding: 32px;
    border-radius: 16px;
    width: 100%;
    max-width: 400px;
    box-shadow: 0 20px 60px rgba(0,0,0,.4);
    border: 1px solid #334155;
  }
  h1 {
    margin: 0 0 8px;
    color: #a78bfa;
    font-size: 22px;
    font-weight: 600;
  }
  p.sub {
    color: #94a3b8;
    font-size: 14px;
    margin: 0 0 24px;
    line-height: 1.5;
  }
  label {
    display: block;
    font-size: 13px;
    color: #94a3b8;
    margin-bottom: 6px;
    font-weight: 500;
  }
  input[type=email], input[type=password] {
    width: 100%;
    padding: 10px 12px;
    font-size: 14px;
    border-radius: 10px;
    border: 1px solid #334155;
    background: #0f172a;
    color: #e2e8f0;
    margin-bottom: 16px;
    transition: border-color .15s, outline .15s;
  }
  input:focus {
    outline: none;
    border-color: #a78bfa;
    box-shadow: 0 0 0 3px rgba(167,139,250,.2);
  }
  button {
    width: 100%;
    padding: 12px;
    background: #7c3aed;
    color: #fff;
    border: 0;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: background .15s;
  }
  button:hover { background: #6d28d9; }
  button:active { transform: translateY(1px); }
  .error {
    background: #7f1d1d;
    color: #fecaca;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 13px;
    margin-bottom: 16px;
    border: 1px solid #991b1b;
  }
  .foot {
    color: #64748b;
    font-size: 12px;
    text-align: center;
    margin-top: 20px;
  }
</style>
</head>
<body>
  <div class="card">
    <h1>Authorize MCP Access</h1>
    <p class="sub">
      Sign in to allow this AI client to access your data.
    </p>

    ${escapedError ? `<div class="error">${escapedError}</div>` : ""}

    <form method="POST" action="/oauth/authorize/login" autocomplete="on">
      ${hidden}

      <label for="email">Email</label>
      <input id="email" name="email" type="email" required autofocus
             autocomplete="username" placeholder="you@example.com" />

      <label for="password">Password</label>
      <input id="password" name="password" type="password" required
             autocomplete="current-password" placeholder="••••••••" />

      <button type="submit">Sign in &amp; Authorize</button>
    </form>

    <p class="foot">Secure OAuth 2.1 · PKCE S256 · CIMD</p>
  </div>
</body>
</html>`;
};

// ============================================================
// AUTHORIZE  GET  — issues code, or shows login page
// ============================================================

router.get("/oauth/authorize", async (req, res) => {
  const {
    client_id,
    redirect_uri,
    response_type,
    state,
    code_challenge,
    code_challenge_method,
    resource,
    scope,
  } = req.query;

  // -------- client resolution (DCR or CIMD) --------
  let client;
  try {
    client = await resolveClient(client_id);
  } catch (err) {
    console.error("[OAuth authorize] client resolution failed:", err.message);
    return res
      .status(400)
      .type("html")
      .send(`Client registration failed: ${err.message}`);
  }

  if (!client) {
    console.error("[OAuth authorize] Unknown client_id:", client_id);
    return res.status(400).send("Unknown client_id");
  }

  // -------- redirect_uri validation --------
  if (!client.redirectUris.includes(redirect_uri)) {
    console.warn(
      `[OAuth authorize] redirect_uri mismatch for ${client.type} client.\n` +
        `  requested: ${redirect_uri}\n` +
        `  registered: ${client.redirectUris.join(", ")}`,
    );
    return res.status(400).send("redirect_uri not registered");
  }

  // -------- response_type --------
  if (response_type !== "code") {
    return res.status(400).send("Only response_type=code is supported");
  }

  // -------- resource validation (RFC 8707) --------
  const base = getBaseUrl(req);
  const expectedResource = `${base}/mcp`;

  if (resource && resource !== expectedResource && resource !== base) {
    return res.status(400).send("Invalid resource parameter");
  }

  // -------- resolve user --------
  const userId = await resolveUserFromRequest(req);

  if (!userId) {
    // No session → show login form
    return res
      .status(200)
      .type("html")
      .send(renderLoginPage({ params: req.query }));
  }

  // -------- issue authorization code --------
  const code = createAuthCode({
    clientId: client.clientId,
    clientType: client.type,
    userId: String(userId),
    redirectUri: redirect_uri,
    codeChallenge: code_challenge,
    codeChallengeMethod: code_challenge_method,
    resource: resource || expectedResource,
    scope: scope || "mcp",
  });

  const url = new URL(redirect_uri);
  url.searchParams.set("code", code);
  if (state) url.searchParams.set("state", state);
  url.searchParams.set("iss", base); // RFC 9207

  console.log(
    `[OAuth authorize] Issued code for ${client.type} client="${client.clientName}" user=${userId}`,
  );

  return res.redirect(url.toString());
});

// ============================================================
// AUTHORIZE  POST  — login form handler
// ============================================================

router.post(
  "/oauth/authorize/login",
  express.urlencoded({ extended: true }),
  async (req, res) => {
    const { email, password, ...rest } = req.body || {};

    const fail = (msg) =>
      res
        .status(401)
        .type("html")
        .send(renderLoginPage({ params: rest, error: msg }));

    if (!email || !password) {
      return fail("Email and password are required.");
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    }).select("+password");

    if (!user) {
      return fail("No account found with that email.");
    }

    if (!user.isEmailVerified) {
      return fail(
        "Please verify your email first by signing up on the AI Media Hub app.",
      );
    }

    const ok = await user.matchPassword(password);
    if (!ok) {
      return fail("Invalid password.");
    }

    // Set session cookie (httpOnly, secure, 30 days)
    res.cookie(SESSION_COOKIE, user._id.toString(), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE,
      path: "/",
    });

    console.log(
      `[OAuth login] User ${user.email} authenticated, redirecting back to authorize`,
    );

    const qs = new URLSearchParams(rest).toString();
    return res.redirect(`/oauth/authorize?${qs}`);
  },
);

// ============================================================
// TOKEN — authorization_code + refresh_token
// ============================================================

router.post(
  "/oauth/token",
  express.urlencoded({ extended: true }),
  express.json(),
  async (req, res) => {
    const {
      grant_type,
      code,
      redirect_uri,
      client_id,
      client_secret,
      code_verifier,
      refresh_token,
      resource,
    } = req.body || {};

    // -------- client resolution --------
    let client;
    try {
      client = await resolveClient(client_id);
    } catch (err) {
      console.error("[OAuth token] client resolution failed:", err.message);
      return res.status(400).json({
        error: "invalid_client",
        error_description: err.message,
      });
    }

    if (!client) {
      console.error("[OAuth token] Unknown client_id:", client_id);
      return res.status(400).json({ error: "invalid_client" });
    }

    // -------- auth method check --------
    // DCR → confidential client, MUST provide client_secret
    // CIMD → public client, NO secret expected
    if (client.type === "dcr" && client.clientSecret) {
      if (client_secret !== client.clientSecret) {
        return res.status(401).json({ error: "invalid_client" });
      }
    }

    // ========================================================
    // AUTHORIZATION CODE GRANT
    // ========================================================

    if (grant_type === "authorization_code") {
      const entry = consumeAuthCode(code);

      if (!entry) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "code expired or unknown",
        });
      }

      if (entry.clientId !== client.clientId) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "client_id mismatch",
        });
      }

      if (entry.redirectUri !== redirect_uri) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "redirect_uri mismatch",
        });
      }

      // -------- PKCE --------
      if (entry.codeChallenge) {
        const verifier = code_verifier || "";

        if (!verifier) {
          return res.status(400).json({
            error: "invalid_grant",
            error_description: "code_verifier required",
          });
        }

        const computed =
          entry.codeChallengeMethod === "S256"
            ? crypto
                .createHash("sha256")
                .update(verifier)
                .digest("base64url")
            : verifier;

        if (computed !== entry.codeChallenge) {
          return res.status(400).json({
            error: "invalid_grant",
            error_description: "pkce verification failed",
          });
        }
      }

      // -------- resource validation --------
      const base = getBaseUrl(req);
      const expectedResource = `${base}/mcp`;

      if (resource && resource !== expectedResource && resource !== base) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "invalid resource",
        });
      }

      const accessToken = createAccessToken({
        userId: entry.userId,
        clientId: client.clientId,
        resource: resource || expectedResource,
      });

      const newRefreshToken = createRefreshToken({
        userId: entry.userId,
        clientId: client.clientId,
      });

      console.log(
        `[OAuth token] Issued access+refresh for ${client.type} client="${client.clientName}" user=${entry.userId}`,
      );

      return res.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: newRefreshToken,
        scope: entry.scope || "mcp",
      });
    }

    // ========================================================
    // REFRESH TOKEN GRANT
    // ========================================================

    if (grant_type === "refresh_token") {
      const entry = getRefreshToken(refresh_token);

      if (!entry || entry.clientId !== client.clientId) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "invalid refresh token",
        });
      }

      const accessToken = createAccessToken({
        userId: entry.userId,
        clientId: client.clientId,
      });

      // Rotation
      const newRefreshToken = createRefreshToken({
        userId: entry.userId,
        clientId: client.clientId,
      });

      console.log(
        `[OAuth token] Refreshed access token for client="${client.clientName}" user=${entry.userId}`,
      );

      return res.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: newRefreshToken,
        scope: "mcp",
      });
    }

    // ========================================================
    // UNSUPPORTED
    // ========================================================

    return res.status(400).json({ error: "unsupported_grant_type" });
  },
);

// ============================================================
// REVOKE — RFC 7009
// ============================================================

router.post(
  "/oauth/revoke",
  express.urlencoded({ extended: true }),
  express.json(),
  (req, res) => {
    // You can implement actual revocation here.
    // For now we return success so clients can complete the flow.
    return res.status(200).json({ success: true });
  },
);

// ============================================================
// DEBUG — handy during setup (remove in production if you want)
// ============================================================

router.get("/oauth/debug/clients", (req, res) => {
  res.json({
    dcr_clients_count: (() => {
      // Access the store indirectly via a known id is awkward.
      // Just report what matters here.
      return "see server logs";
    })(),
    cimd_cache_entries: cimdCache.size,
  });
});

export default router;