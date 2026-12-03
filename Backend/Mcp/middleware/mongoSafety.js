import mongoose from "mongoose";

/**
 * MongoDB Atlas idle connections periodically close.
 * Without listeners, mongoose 'error' events become uncaught
 * exceptions in Node → process crash.
 *
 * These handlers log and let the driver auto-reconnect.
 */
export const attachMongoSafetyNets = () => {
  mongoose.connection.on("error", (err) => {
    console.error("[mcp] MongoDB connection error:", err?.message || err);
  });

  mongoose.connection.on("disconnected", () => {
    console.error("[mcp] MongoDB disconnected — auto-reconnect pending");
  });

  mongoose.connection.on("reconnected", () => {
    console.error("[mcp] MongoDB reconnected");
  });
};
