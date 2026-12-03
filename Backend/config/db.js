import mongoose from "mongoose";
import dns from "node:dns";

if (process.env.VERCEL !== "1") {
  dns.setServers(["1.1.1.1", "1.0.0.1", "8.8.8.8", "8.8.4.4"]);
}

let connectionPromise;
let connectionListenersRegistered = false;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  const mongoURI = process.env.MONGO_URI;
  if (!mongoURI) {
    throw new Error("MONGO_URI is not defined in environment variables");
  }

  console.log(
    "[Database] Connecting with URI:",
    mongoURI.replace(/:([^@]+)@/, ":****@"),
  );

  if (!connectionListenersRegistered) {
    mongoose.connection.on("error", (err) => {
      console.error("[Mongoose Error Event]", err);
    });

    mongoose.connection.on("connected", () => {
      console.log("[Mongoose] connected");
    });

    mongoose.connection.on("disconnected", () => {
      connectionPromise = null;
      console.warn("[Mongoose] disconnected");
    });

    connectionListenersRegistered = true;
  }

  connectionPromise = mongoose
    .connect(mongoURI, {
      serverSelectionTimeoutMS: 15000,
      family: 4,
      tls: true,
    })
    .then((conn) => {
      console.log(
        `[Database]: MongoDB connected successfully - ${conn.connection.host}`,
      );
      return conn.connection;
    })
    .catch((error) => {
      connectionPromise = null;
      console.error(`[Database Error]: ${error.message}`);
      if (error.reason) {
        console.error("[Database] Reason:", error.reason);
      }
      throw error;
    });

  return connectionPromise;
};

export default connectDB;