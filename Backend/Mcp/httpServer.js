import { randomUUID } from "crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import { registerAllTools } from "./tools/index.js";
import { getAccessToken } from "./oauth/store.js";
import { userContextStorage } from "./config/userContext.js";

const sessions = new Map();

const buildServer = () => {
  const server = new McpServer({
    name: "ai-media-hubspot-mcp",
    version: "1.0.0",
  });
  registerAllTools(server);
  return server;
};

// ============================================================
// BEARER AUTH MIDDLEWARE
// ============================================================

const authMiddleware = (req, res, next) => {
  const auth = req.headers.authorization || "";

  if (!auth.startsWith("Bearer ")) {
    const base = process.env.PUBLIC_BASE_URL || "";

    // MCP spec: WWW-Authenticate MUST include resource_metadata + scope
    res
      .status(401)
      .set(
        "WWW-Authenticate",
        `Bearer realm="mcp", resource_metadata="${base}/.well-known/oauth-protected-resource", scope="mcp"`
      )
      .json({ error: "unauthorized" });
    return;
  }

  const token = auth.slice(7);
  const entry = getAccessToken(token);

  if (!entry) {
    const base = process.env.PUBLIC_BASE_URL || "";
    res
      .status(401)
      .set(
        "WWW-Authenticate",
        `Bearer realm="mcp", error="invalid_token", resource_metadata="${base}/.well-known/oauth-protected-resource"`
      )
      .json({ error: "invalid_token" });
    return;
  }

  req.mcpUserId = entry.userId;
  next();
};

// ============================================================
// MOUNT
// ============================================================

export const mountMcpHttp = (app) => {
  // ---------- POST /mcp ----------
  app.post("/mcp", authMiddleware, async (req, res) => {
    try {
      const sessionId = req.headers["mcp-session-id"];
      let transport = sessionId ? sessions.get(sessionId) : null;
      let server;

      if (!transport) {
        transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (sid) => {
            sessions.set(sid, transport);
            console.error(`[MCP] session started: ${sid}`);
          },
        });

        transport.onclose = () => {
          if (transport.sessionId) {
            sessions.delete(transport.sessionId);
            console.error(
              `[MCP] session closed: ${transport.sessionId}`,
            );
          }
        };

        server = buildServer();
        await server.connect(transport);
      }

      // Wrap in AsyncLocalStorage so tool handlers can read userId
      await userContextStorage.run(
        { userId: req.mcpUserId },
        async () => {
          await transport.handleRequest(req, res, req.body);
        },
      );
    } catch (err) {
      console.error("[MCP HTTP POST] error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "internal_error" });
      }
    }
  });

  // ---------- GET /mcp  (SSE stream) ----------
  app.get("/mcp", authMiddleware, async (req, res) => {
    const sessionId = req.headers["mcp-session-id"];
    const transport = sessionId ? sessions.get(sessionId) : null;

    if (!transport) {
      res.status(400).json({ error: "no_session" });
      return;
    }

    await userContextStorage.run({ userId: req.mcpUserId }, async () => {
      await transport.handleRequest(req, res);
    });
  });

  // ---------- DELETE /mcp ----------
  app.delete("/mcp", authMiddleware, async (req, res) => {
    const sessionId = req.headers["mcp-session-id"];
    const transport = sessionId ? sessions.get(sessionId) : null;

    if (transport) {
      await transport.close();
      sessions.delete(sessionId);
    }

    res.status(204).end();
  });
};