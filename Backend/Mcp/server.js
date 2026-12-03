// Backend/mcp/server.js
//
// MCP server bootstrap. Actual tools, config, aur helpers
// separate modules mein hain — yahan sirf wiring hai.

import "dotenv/config";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import connectDB from "../config/db.js";
import { resolveUserId } from "./config/userContext.js";
import { attachMongoSafetyNets } from "./middleware/mongoSafety.js";
import { registerAllTools } from "./tools/index.js";
import { log } from "./utils/log.js";

// ============================================================
// MONGODB SAFETY NETS
// ============================================================

attachMongoSafetyNets();

// ============================================================
// SERVER + TOOLS
// ============================================================

const server = new McpServer({
  name: "ai-media-hubspot-mcp",
  version: "1.0.0",
});

registerAllTools(server);

// ============================================================
// BOOTSTRAP
// ============================================================

const main = async () => {
  try {
    log("Connecting to MongoDB...");
    await connectDB();
    log("MongoDB connected.");

    try {
      await resolveUserId();
    } catch (err) {
      log(
        `Warning: user context is not yet resolvable — ${err.message}. ` +
          `Tools that need it will fail until MCP_USER_ID/MCP_USER_EMAIL is set.`,
      );
    }

    const transport = new StdioServerTransport();
    await server.connect(transport);

    log("MCP server ready on stdio.");
  } catch (err) {
    log("Fatal startup error:", err.message);
    process.exit(1);
  }
};

main();