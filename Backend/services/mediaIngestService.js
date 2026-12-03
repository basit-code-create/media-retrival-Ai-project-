// Backend/services/mediaIngestService.js
//
// Shared image ingest pipeline used by:
//   - controllers/mediaController.js        (REST POST /api/media)
//   - Mcp/upload/uploadRoutes.js            (MCP create_upload_link → curl)
//
// Responsibilities:
//   1. Validate the raw buffer (size + magic bytes — NEVER trust the client mime).
//   2. Upload to Cloudinary under the user's folder.
//   3. Create the Media doc with processingStatus "pending".
//   4. Enqueue a BullMQ job for background AI indexing (CLIP + Groq Vision).
//   5. On failure after the Cloudinary upload, delete the orphaned asset.

import Media from "../models/Media.js";

import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "./cloudinaryService.js";

import { getEmbeddingModelName } from "./embeddingService.js";

import { enqueueMediaProcessing } from "../queues/mediaQueue.js";

// ============================================================
// CONSTANTS
// ============================================================

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

// ============================================================
// MAGIC-BYTE SNIFFER
// ============================================================
//
// Only these four types are accepted. Client-supplied mimetypes
// are ignored everywhere — Cloudinary and Groq see real image
// bytes, or the upload is rejected.

export const sniffImageMime = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // GIF: "GIF87a" or "GIF89a"
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return "image/gif";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
};

// ============================================================
// SAFE FILE NAME
// ============================================================
//
// Strips directory components and any non [a-zA-Z0-9._-] chars.
// Bounded length so it can never blow past Media.originalName
// maxlength (255).

export const safeFileName = (name) => {
  const raw = String(name || "image");

  const base = raw.split(/[\\/]/).pop() || "image";

  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 200)
    .trim();

  return cleaned || "image";
};

// ============================================================
// INGEST IMAGE
// ============================================================
//
// Public API. Throws on any validation or Cloudinary failure.
// Returns the freshly created Media document (status "pending").
//
// NOTE:
// Background AI indexing (CLIP embedding + Groq Vision analysis)
// is delegated to a BullMQ worker. See:
//   - Backend/queues/mediaQueue.js
//   - Backend/workers/mediaWorker.js
//
// The worker processes jobs with retries + backoff and survives
// server restarts (jobs persist in Redis).

export const ingestImage = async ({
  userId,
  buffer,
  originalName,
}) => {
  if (!userId) {
    throw new Error("userId is required for ingestImage.");
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error("Image buffer is empty.");
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error(
      `Image exceeds the ${Math.floor(
        MAX_IMAGE_BYTES / (1024 * 1024),
      )} MB limit.`,
    );
  }

  const sniffedMime = sniffImageMime(buffer);

  if (!sniffedMime) {
    throw new Error(
      "Unsupported file. Only JPEG, PNG, WebP, and GIF images are allowed.",
    );
  }

  const cleanName = safeFileName(originalName);

  let cloudinaryResult = null;

  try {
    // --------------------------------------------------------
    // 1. CLOUDINARY UPLOAD
    // --------------------------------------------------------

    cloudinaryResult = await uploadToCloudinary(buffer, {
      folder: `ai-media-retrieval/${userId}`,
    });

    if (!cloudinaryResult?.secureUrl) {
      throw new Error("Cloudinary upload failed.");
    }

    // --------------------------------------------------------
    // 2. CREATE MEDIA DOC (status: pending)
    // --------------------------------------------------------

    const media = await Media.create({
      user: userId,

      originalName: cleanName,
      mimeType: sniffedMime,
      fileSize: buffer.length,

      cloudinaryPublicId: cloudinaryResult.publicId,
      cloudinaryUrl: cloudinaryResult.secureUrl,

      mediaType: "image",
      width: cloudinaryResult.width,
      height: cloudinaryResult.height,

      embedding: [],
      contentEmbedding: [],
      embeddingModel: getEmbeddingModelName(),

      aiSummary: "",
      extractedText: "",
      aiDetails: {},
      description: "AI analysis is processing in the background...",
      tags: [],

      processingStatus: "pending",
      processingError: null,
    });

    // --------------------------------------------------------
    // 3. ENQUEUE BACKGROUND AI JOB (BullMQ + Redis)
    // --------------------------------------------------------
    //
    // The worker picks this up, runs CLIP + Groq Vision, and
    // marks the doc as "completed" or "failed".
    //
    // If Redis is unreachable, we mark the media as failed and
    // surface an error so the client knows to retry. The
    // Cloudinary asset is intentionally kept — the user can
    // still see their upload in the gallery, and an admin can
    // re-enqueue it later.
    // --------------------------------------------------------

    try {
      await enqueueMediaProcessing({ mediaId: media._id });
    } catch (queueError) {
      console.error(
        `[Media Ingest] Failed to enqueue job for ${media._id}:`,
        queueError.message,
      );

      media.processingStatus = "failed";
      media.processingError =
        "Background queue unavailable. Please retry.";
      await media.save();

      throw new Error(
        "Upload accepted but background queue is unavailable. Please retry.",
      );
    }

    return media;
  } catch (error) {
    // --------------------------------------------------------
    // ROLLBACK CLOUDINARY ORPHAN
    // --------------------------------------------------------
    //
    // If anything fails BEFORE the media doc is fully created
    // and enqueued, delete the Cloudinary asset so we don't
    // leak storage.
    //
    // We do NOT roll back if the media doc was created and only
    // the enqueue failed — that's handled above by marking the
    // doc as failed (so the user sees the upload in their
    // gallery and can retry).
    // --------------------------------------------------------

    const mediaWasCreated = Boolean(
      error?.message?.includes("background queue is unavailable"),
    );

    if (
      !mediaWasCreated &&
      cloudinaryResult?.publicId
    ) {
      try {
        await deleteFromCloudinary(cloudinaryResult.publicId);
      } catch (cleanupError) {
        console.error(
          `[Cloudinary Cleanup Error]: ${cleanupError.message}`,
        );
      }
    }

    throw error;
  }
};