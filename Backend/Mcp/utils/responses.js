/**
 * Standard JSON text response for MCP tools.
 */
export const jsonResult = (payload) => ({
  content: [
    {
      type: "text",
      text: JSON.stringify(payload, null, 2),
    },
  ],
});

/**
 * Standard error response for MCP tools.
 */
export const errorResult = (message) => ({
  isError: true,
  content: [
    {
      type: "text",
      text: message,
    },
  ],
});