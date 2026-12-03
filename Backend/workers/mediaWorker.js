// Backend/workers/mediaWorker.js

import { Worker } from "bullmq";

import Media from "../models/Media.js";
import { getRedisConnectionOptions } from "../config/redis.js";
import { MEDIA_QUEUE_NAME } from "../queues/mediaQueue.js";

import {
  generateImageEmbedding,
  generateContentEmbedding,
  getEmbeddingDimensions,
} from "../services/embeddingService.js";

import {
  analyzeImageWithGroq,
  buildMediaKnowledgeText,
} from "../services/groqService.js";

import { invalidateUserMedia } from "../utils/cache.js";

let worker = null;

// ============================================================
// SIMPLE LOG HELPERS
// ============================================================

const stamp = () => new Date().toTimeString().slice(0, 8);

// Terminal pe print + Bull Board ke Logs tab mein bhi bhejo
const log = async (job, message) => {
  const line = `[${stamp()}] ${message}`;
  console.log(`[Media Worker] ${line}`);
  try {
    await job.log(line);
  } catch {
    /* ignore */
  }
};

// Ek step ko wrap karo — start/done/fail khud log hoga
const step = async (job, name, percent, fn) => {
  const started = Date.now();
  await log(job, `▶ START: ${name}`);

  if (typeof percent === "number") {
    try {
      await job.updateProgress(percent);
    } catch {}
  }

  try {
    const result = await fn();
    await log(job, `✓ DONE: ${name} (${Date.now() - started}ms)`);
    return result;
  } catch (err) {
    await log(job, `✗ FAIL: ${name} (${Date.now() - started}ms) — ${err.message}`);
    throw err;
  }
};

// ============================================================
// MAIN PROCESSOR
// ============================================================

const processMedia = async (job) => {
  const { mediaId } = job.data;

  await log(job, `Job started — mediaId=${mediaId}`);

  // ----------------------------------------------------------
  // 1. Fetch media doc
  // ----------------------------------------------------------
  const media = await step(job, "Fetch media from MongoDB", 5, async () => {
    const doc = await Media.findById(mediaId);
    if (!doc) throw new Error(`Media ${mediaId} no longer exists.`);
    return doc;
  });

  await log(
    job,
    `Media: ${media.originalName} · ${media.mimeType} · ${(media.fileSize / 1024).toFixed(1)} KB`,
  );

  if (media.processingStatus !== "processing") {
    media.processingStatus = "processing";
    media.processingError = null;
    await media.save();
  }

  // ----------------------------------------------------------
  // 2. Cloudinary CDN buffer
  // ----------------------------------------------------------
  await step(job, "Wait for Cloudinary CDN (1.5s)", 10, async () => {
    await new Promise((r) => setTimeout(r, 1500));
  });

  // ----------------------------------------------------------
  // 3. CLIP image embedding + Groq Vision (parallel)
  // ----------------------------------------------------------
  await log(job, "Running CLIP image + Groq Vision in parallel...");

  const [imageEmbedding, aiMetadata] = await step(
    job,
    "CLIP image embedding + Groq Vision analysis",
    40,
    async () =>
      Promise.all([
        generateImageEmbedding(media.cloudinaryUrl),
        analyzeImageWithGroq(media.cloudinaryUrl),
      ]),
  );

  await log(job, `CLIP: ${imageEmbedding.length}-d image embedding`);
  await log(
    job,
    `Vision: documentType="${aiMetadata.documentType}" · tags=${JSON.stringify(aiMetadata.tags || [])} · summary=${(aiMetadata.summary || "").length}c`,
  );

  if (imageEmbedding.length !== getEmbeddingDimensions()) {
    throw new Error(
      `Invalid image embedding dimension. Expected ${getEmbeddingDimensions()}, got ${imageEmbedding.length}.`,
    );
  }

  // ----------------------------------------------------------
  // 4. Build knowledge + content embedding
  // ----------------------------------------------------------
  const knowledgeText = buildMediaKnowledgeText(aiMetadata);
  await log(job, `Knowledge text: ${knowledgeText.length} chars`);

  const contentEmbedding = await step(
    job,
    "Content embedding from knowledge text",
    75,
    async () => (knowledgeText ? generateContentEmbedding(knowledgeText) : []),
  );

  await log(job, `Content embedding: ${contentEmbedding.length}-d`);

  if (
    contentEmbedding.length > 0 &&
    contentEmbedding.length !== getEmbeddingDimensions()
  ) {
    throw new Error(
      `Invalid content embedding dimension. Expected ${getEmbeddingDimensions()}, got ${contentEmbedding.length}.`,
    );
  }

  // ----------------------------------------------------------
  // 5. Save to MongoDB
  // ----------------------------------------------------------
  await step(job, "Save AI metadata to MongoDB", 90, async () => {
    media.embedding = imageEmbedding;
    media.contentEmbedding = contentEmbedding;
    media.aiSummary = aiMetadata.summary || "";
    media.extractedText = aiMetadata.extractedText || "";
    media.aiDetails = { ...aiMetadata, knowledgeText };
    media.description = aiMetadata.summary || aiMetadata.scene || "";
    media.tags = aiMetadata.tags || [];
    media.processingStatus = "completed";
    media.processingError = null;
    await media.save();
  });

  // ----------------------------------------------------------
  // 6. Invalidate cache
  // ----------------------------------------------------------
  await step(job, "Invalidate user media cache", 98, async () => {
    await invalidateUserMedia(String(media.user));
  });

  try {
    await job.updateProgress(100);
  } catch {}

  const totalMs = Date.now() - job.processedOn;
  await log(job, `✓ Job completed successfully in ${totalMs}ms`);

  // Return value → Bull Board "Return Value" tab
  return {
    mediaId: String(media._id),
    userId: String(media.user),
    originalName: media.originalName,
    documentType: aiMetadata.documentType,
    tags: aiMetadata.tags || [],
    imageEmbeddingDim: imageEmbedding.length,
    contentEmbeddingDim: contentEmbedding.length,
    totalDurationMs: totalMs,
    completedAt: new Date().toISOString(),
  };
};

// ============================================================
// WORKER LIFECYCLE
// ============================================================

export const startMediaWorker = () => {
  if (worker) return worker;

  worker = new Worker(MEDIA_QUEUE_NAME, processMedia, {
    connection: getRedisConnectionOptions(),
    concurrency: Number(process.env.MEDIA_WORKER_CONCURRENCY) || 3,
    drainDelay: 10,             // keep workers visible in Bull Board
    stalledInterval: 60_000,
  });

  worker.on("ready", () => {
    console.log("[Media Worker] Ready.");
  });

  worker.on("completed", (job) => {
    console.log(`[Media Worker] Job ${job.id} completed.`);
  });

  worker.on("failed", async (job, err) => {
    console.error(`[Media Worker] Job ${job?.id} failed:`, err.message);

    const mediaId = job?.data?.mediaId;
    if (!mediaId) return;

    const maxAttempts = job?.opts?.attempts ?? 1;
    const made = job?.attemptsMade ?? 0;

    // Retry pending — do not mark failed yet
    if (made < maxAttempts) {
      try {
        await job.log(`[${stamp()}] Retry scheduled (${made}/${maxAttempts})`);
      } catch {}
      return;
    }

    // Final attempt exhausted → mark failed in DB
    try {
      const doc = await Media.findByIdAndUpdate(mediaId, {
        processingStatus: "failed",
        processingError: err.message,
      });
      if (doc) await invalidateUserMedia(String(doc.user));
    } catch (updateErr) {
      console.error(
        "[Media Worker] Could not mark media as failed:",
        updateErr.message,
      );
    }
  });

  worker.on("error", (err) => {
    console.error("[Media Worker Error]:", err.message);
  });

  worker.on("stalled", (jobId) => {
    console.warn(`[Media Worker] Job ${jobId} stalled.`);
  });

  console.log("[Media Worker] Started.");
  return worker;
};

export const stopMediaWorker = async () => {
  if (worker) {
    await worker.close();
    worker = null;
    console.log("[Media Worker] Stopped.");
  }
};