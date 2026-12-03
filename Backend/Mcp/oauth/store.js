import crypto from "crypto";

const clients = new Map();
const authCodes = new Map();
const accessTokens = new Map();
const refreshTokens = new Map();

const random = (bytes = 32) => crypto.randomBytes(bytes).toString("hex");

export const registerClient = ({ clientName, redirectUris, applicationType }) => {
  const clientId = random(16);
  const clientSecret = random(32);
  const client = {
    clientId,
    clientSecret,
    clientName: clientName || "MCP Client",
    redirectUris,
    applicationType: applicationType || "web",
    createdAt: Date.now(),
  };
  clients.set(clientId, client);
  return client;
};

export const getClient = (clientId) => clients.get(clientId);

export const createAuthCode = (data) => {
  const code = random(24);
  authCodes.set(code, { ...data, expiresAt: Date.now() + 5 * 60 * 1000 });
  return code;
};

export const consumeAuthCode = (code) => {
  const entry = authCodes.get(code);
  if (!entry) return null;
  authCodes.delete(code);
  if (entry.expiresAt < Date.now()) return null;
  return entry;
};

export const createAccessToken = ({ userId, clientId, resource }) => {
  const token = random(32);
  accessTokens.set(token, {
    userId,
    clientId,
    resource: resource || null,
    expiresAt: Date.now() + 60 * 60 * 1000,
  });
  return token;
};

export const createRefreshToken = ({ userId, clientId }) => {
  const token = random(32);
  refreshTokens.set(token, {
    userId,
    clientId,
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  });
  return token;
};

export const getAccessToken = (token) => {
  const entry = accessTokens.get(token);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    accessTokens.delete(token);
    return null;
  }
  return entry;
};

export const getRefreshToken = (token) => {
  const entry = refreshTokens.get(token);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    refreshTokens.delete(token);
    return null;
  }
  return entry;
};