/**
 * All MCP logging goes to stderr.
 * stdout is reserved exclusively for MCP protocol frames.
 */
export const log = (...args) => console.error("[mcp]", ...args);