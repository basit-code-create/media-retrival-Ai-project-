// Backend/mcp/index.js
//
// Process entry point.
//
// MCP stdout pe protocol frames bhejta hai. Isliye console.log/info/warn
// ko stderr pe redirect karte hain — warna db.js/cloudinary.js ke logs
// handshake tod denge.
//
// Safety nets: uncaughtException aur unhandledRejection ko log karo,
// process ko zinda rakho — warna idle MongoDB/AI timeouts pe process
// crash hoga aur Claude Desktop "Server disconnected" dikhayega.

const toStderr = (...args) =>
  process.stderr.write(
    args
      .map((a) => (typeof a === "string" ? a : JSON.stringify(a)))
      .join(" ") + "\n",
  );

console.log = toStderr;
console.info = toStderr;
console.debug = toStderr;
console.warn = toStderr;
// console.error already writes to stderr — leave it alone.

// ============================================================
// SAFETY NETS
// ============================================================

process.on("uncaughtException", (err) => {
  console.error("[mcp] Uncaught exception:", err?.stack || err);
});

process.on("unhandledRejection", (reason) => {
  console.error("[mcp] Unhandled rejection:", reason);
});

process.on("warning", (warning) => {
  console.error("[mcp] Warning:", warning?.message || warning);
});

// ⚠️ Dynamic import — console override ke BAAD server load karo.
// ⚠️ stdin.resume() NAHI karte — StdioServerTransport khud attach
//    karta hai, aur hum pehle resume karein toh Claude ka initialize
//    message DROP ho jayega.
await import("./server.js");