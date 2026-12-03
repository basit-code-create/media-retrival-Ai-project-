import mongoose from "mongoose";
import dns from "node:dns";

// ============================================================
// DNS OVERRIDE
// ============================================================
//
// Node.js uses its own DNS resolver (c-ares), NOT the OS
// resolver. On unstable networks / changing ISPs / some WiFi
// routers, c-ares fails to resolve SRV records even when the
// OS can (nslookup / ping works, but Node fails).
//
// Forcing Cloudflare + Google DNS makes SRV resolution
// reliable regardless of which network you're on.
//
// Order matters — first is primary, second is fallback:
//   1.1.1.1  → Cloudflare (fastest)
//   1.0.0.1  → Cloudflare secondary
//   8.8.8.8  → Google
//   8.8.4.4  → Google secondary
// ============================================================

dns.setServers(["1.1.1.1", "1.0.0.1", "8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error("MONGO_URI is not defined in environment variables");
    }

    // Debug — URI partially print karo (password hide)
    console.log(
      "[Database] Connecting with URI:",
      mongoURI.replace(/:([^@]+)@/, ":****@"),
    );

    mongoose.connection.on("error", (err) => {
      console.error("[Mongoose Error Event]", err);
    });

    mongoose.connection.on("connected", () => {
      console.log("[Mongoose] connected");
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("[Mongoose] disconnected");
    });

    const conn = await mongoose.connect(mongoURI, {
      // 5s bohot kam tha — unstable network pe timeout ho jata tha
      serverSelectionTimeoutMS: 15000,

      // Force IPv4 — kuch ISPs IPv6 route nahi kar paate
      // aur MongoDB Atlas mostly IPv4 pe reachable hota hai
      family: 4,

      // Explicit TLS — Windows pe kabhi-kabhi handshake
      // ssl=true query param se reliably trigger nahi hota
      tls: true,
    });

    console.log(
      `[Database]: MongoDB connected successfully - ${conn.connection.host}`,
    );
  } catch (error) {
    console.error(`[Database Error]: ${error.message}`);

    if (error.reason) {
      console.error("[Database] Reason:", error.reason);
    }

    // Actionable hints
    if (error.message.includes("querySrv")) {
      console.error(
        "\n[Database Hint] DNS SRV lookup failed. " +
        "Make sure dns.setServers([...]) is at the TOP of this file, " +
        "before any other import.",
      );
    }

    if (error.message.includes("IP that isn't whitelisted")) {
      console.error(
        "\n[Database Hint] Add your current IP to Atlas:\n" +
        "  https://cloud.mongodb.com → Network Access → Add IP",
      );
    }

    // Stop application if database connection fails
    process.exit(1);
  }
};

export default connectDB;