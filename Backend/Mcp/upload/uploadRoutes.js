
import express from "express";
import multer from "multer";
import cors from "cors";

import {
  ingestImage,
  MAX_IMAGE_BYTES,
} from "../../services/mediaIngestService.js";

import {
  getLiveToken,
  consumeUpload,
  tokenPreview,
} from "./tokenStore.js";

import {
  renderUploadPage,
  renderSuccessPage,
  renderErrorPage,
} from "./views/index.js";

// Re-export so existing importers of uploadRoutes.js keep working.
// (uploadTools.js currently does:
//    import { createUploadToken } from "../upload/uploadRoutes.js";)
// New code should import from tokenStore.js directly.
export { createUploadToken } from "./tokenStore.js";

// ============================================================
// MIDDLEWARE
// ============================================================

// The global CORS policy only allows http://localhost:5000.
// MCP uploads arrive from the Claude sandbox, ngrok, or browsers,
// so we relax CORS on this router only. No cookies, no creds —
// the URL token is the credential.
const uploadCors = cors({
  origin: true,
  methods: ["POST", "GET", "OPTIONS"],
  allowedHeaders: ["Content-Type", "ngrok-skip-browser-warning"],
});

// Lenient multer: no mimetype filter (curl sends octet-stream).
// Real validation is magic-byte sniffing in ingestImage().
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
}).single("image");

// ============================================================
// HELPERS
// ============================================================

// Pick HTML vs JSON presentation from the Accept header.
const wantsHtml = (req) => {
  const accept = String(req.headers.accept || "");
  return (
    accept.includes("text/html") &&
    !accept.includes("application/json")
  );
};

// Send either an HTML error page or a JSON error body,
// depending on the client.
const sendError = (req, res, status, title, message) => {
  if (wantsHtml(req)) {
    return res
      .status(status)
      .type("html")
      .send(renderErrorPage({ title, message }));
  }
  return res.status(status).json({ success: false, message });
};

// ============================================================
// ROUTER
// ============================================================

const router = express.Router();

router.options("/mcp-upload/:token", uploadCors);

// ------------------------------------------------------------
// POST /mcp-upload/:token
// ------------------------------------------------------------

router.post(
  "/mcp-upload/:token",

  uploadCors,

  // 1. Validate the token before reading the multipart body.
  (req, res, next) => {
    const entry = getLiveToken(req.params.token);

    if (!entry) {
      return sendError(
        req,
        res,
        410,
        "Upload Link Expired",
        "This upload link is invalid, expired, or has reached its upload limit.",
      );
    }

    req.uploadToken = entry;
    next();
  },

  // 2. Parse the multipart body.
  (req, res, next) => {
    upload(req, res, (err) => {
      if (!err) return next();

      const isLimit =
        err?.code === "LIMIT_FILE_SIZE" ||
        err?.code === "LIMIT_FILE_COUNT";

      const message = isLimit
        ? `Image exceeds the ${Math.floor(
            MAX_IMAGE_BYTES / (1024 * 1024),
          )} MB limit.`
        : err?.message || "Upload failed.";

      return sendError(req, res, 400, "Upload Failed", message);
    });
  },

  // 3. Run the shared ingest pipeline.
  async (req, res) => {
    const entry = req.uploadToken;

    // Guard against a parallel request exhausting the token
    // between validation and now.
    if (entry.uses >= entry.maxUses) {
      return sendError(
        req,
        res,
        410,
        "Upload Limit Reached",
        "This upload link has reached its upload limit.",
      );
    }

    if (!req.file || !req.file.buffer?.length) {
      return sendError(
        req,
        res,
        400,
        "No Image Selected",
        "No image was provided. Send it as a multipart field named 'image'.",
      );
    }

    try {
      const media = await ingestImage({
        userId: entry.userId,
        buffer: req.file.buffer,
        originalName: req.file.originalname,
      });

      consumeUpload(entry);

      console.log(
        `[MCP Upload] token=${tokenPreview(
          req.params.token,
        )} uses=${entry.uses}/${entry.maxUses} media=${media._id}`,
      );

      // ---- Browser: friendly HTML success page ----
      if (wantsHtml(req)) {
        return res.status(201).type("html").send(
          renderSuccessPage({
            media: {
              originalName: media.originalName,
              cloudinaryUrl: media.cloudinaryUrl,
            },
            remaining: entry.maxUses - entry.uses,
          }),
        );
      }

      // ---- curl / MCP: JSON (unchanged contract) ----
      return res.status(201).json({
        success: true,
        media: {
          id: media._id,
          originalName: media.originalName,
          cloudinaryUrl: media.cloudinaryUrl,
          processingStatus: media.processingStatus,
        },
      });
    } catch (error) {
      console.error("[MCP Upload Error]", error.message);

      const message = /Unsupported file/i.test(error.message)
        ? "Unsupported file. Only JPEG, PNG, WebP, and GIF images are allowed."
        : error.message || "Upload failed.";

      return sendError(req, res, 400, "Upload Failed", message);
    }
  },
);

// ------------------------------------------------------------
// GET /mcp-upload/:token — browser fallback form
// ------------------------------------------------------------

router.get("/mcp-upload/:token", uploadCors, (req, res) => {
  const entry = getLiveToken(req.params.token);

  if (!entry) {
    return res
      .status(410)
      .type("html")
      .send(
        renderErrorPage({
          title: "Upload Link Expired",
          message:
            "This upload link is invalid, expired, or has reached its upload limit. Ask Claude for a fresh link.",
        }),
      );
  }

  return res.status(200).type("html").send(renderUploadPage(req.params.token));
});

export default router;