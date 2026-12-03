import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import mediaRoutes from "./routes/mediaRoutes.js";
import connectCloudinary from "./config/cloudinary.js";
import embeddingRoutes from "./routes/embeddingRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import liveVoiceRoutes from "./routes/liveVoiceRoutes.js";
import admissionRoutes from "./routes/admissionRoutes.js";

import oauthRouter from "./Mcp/oauth/server.js";
import { mountMcpHttp } from "./Mcp/httpServer.js";
import cookieParser from "cookie-parser";
import uploadRouter from "./Mcp/upload/uploadRoutes.js";

import {
  startMediaWorker,
  stopMediaWorker,
} from "./workers/mediaWorker.js";
import { closeMediaQueue } from "./queues/mediaQueue.js";
import { closeCacheClient, getCacheClient } from "./config/cacheClient.js";
import { mountBullBoard } from "./queues/bullBoard.js";

const app = express();
const isVercel = process.env.VERCEL === "1";

// Global Middlewares
app.set("trust proxy", 1);

app.use(
  cors({
    // origin: "http://localhost:3000",
     origin: true,  
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("API is running successfully...");
});

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

// === NEW: OAuth + discovery (must come before MCP mount) ===
app.use(oauthRouter);
app.use(uploadRouter);
mountMcpHttp(app);

// API Routes
app.use("/api/auth", authRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/media", mediaRoutes);

app.use("/api/embedding", embeddingRoutes);

app.use("/api/chats", chatRoutes);

app.use("/api/live-voice", liveVoiceRoutes);

app.use("/api/admission", admissionRoutes);

// Mount BullMQ Dashboard (protected by HTTP Basic Auth)
if (!isVercel) {
  mountBullBoard(app);
}
// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const cloudinaryConfigured = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
].every((key) => process.env[key]);

if (cloudinaryConfigured) {
  connectCloudinary();
} else if (isVercel) {
  console.error("[Cloudinary] Missing Vercel environment variables.");
} else {
  connectCloudinary();
}

if (isVercel) {
  console.log("[Server] Running as a Vercel function.");
} else {
  connectDB().catch((error) => {
    console.error("[Database] Startup failed:", error.message);
    process.exit(1);
  });
  getCacheClient();
  startMediaWorker();

  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    console.log(
      `[Server]: Running in ${process.env.NODE_ENV} mode on port ${PORT}`,
    );
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] ${signal} received. Shutting down...`);

    server.close(async () => {
      try {
        await stopMediaWorker();
        await closeMediaQueue();
        await closeCacheClient();
      } catch (err) {
        console.error("[Shutdown Error]:", err.message);
      }

      process.exit(0);
    });

    setTimeout(() => process.exit(1), 15_000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

export default app;
