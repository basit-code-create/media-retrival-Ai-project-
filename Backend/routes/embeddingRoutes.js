import express from "express";
import asyncHandler from "express-async-handler";

import Media from "../models/Media.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  generateTextEmbedding,
  getEmbeddingModelName,
} from "../services/embeddingService.js";
import mongoose from "mongoose";

const router = express.Router();

/**
 * @desc    Test CLIP text embedding
 * @route   POST /api/embedding/text
 * @access  Private
 */
router.post(
  "/text",
  asyncHandler(async (req, res) => {
    const { text } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      res.status(400);
      throw new Error("Text is required.");
    }

    const embedding = await generateTextEmbedding(text);

    res.status(200).json({
      success: true,
      message: "Text embedding generated successfully.",
      text: text.trim(),
      embeddingModel: getEmbeddingModelName(),
      dimensions: embedding.length,
      embeddingPreview: embedding.slice(0, 10),
    });
  }),
);

// =====================================================
// TEMPORARY DIAGNOSTIC ENDPOINT
// Does NOT affect existing search/chat functionality.
// =====================================================
router.post(
  "/compare",
  protect,
  asyncHandler(async (req, res) => {
    const { imageId, queries } = req.body;

    // Validate imageId
    if (!imageId || !mongoose.Types.ObjectId.isValid(imageId)) {
      res.status(400);
      throw new Error("A valid imageId is required.");
    }

    // Validate queries
    if (!Array.isArray(queries) || queries.length === 0) {
      res.status(400);
      throw new Error("queries must be a non-empty array.");
    }

    // Limit diagnostic queries
    if (queries.length > 10) {
      res.status(400);
      throw new Error("Maximum 10 queries are allowed.");
    }

    // Find image owned by logged-in user
    const media = await Media.findOne({
      _id: imageId,
      user: req.user._id,
    }).select("_id originalName cloudinaryUrl embedding embeddingModel");

    if (!media) {
      res.status(404);
      throw new Error("Media not found.");
    }

    // Check stored image embedding
    if (!Array.isArray(media.embedding) || media.embedding.length !== 512) {
      res.status(400);
      throw new Error("Stored image embedding is missing or invalid.");
    }

    // Calculate cosine similarity
    // Both embeddings are normalized, so dot product = cosine similarity.
    const cosineSimilarity = (a, b) => {
      if (a.length !== b.length) {
        throw new Error("Embedding dimensions do not match.");
      }

      let similarity = 0;

      for (let i = 0; i < a.length; i++) {
        similarity += a[i] * b[i];
      }

      return similarity;
    };

    // Generate text embeddings and compare
    const comparisons = [];

    for (const query of queries) {
      if (typeof query !== "string" || !query.trim()) {
        comparisons.push({
          query,
          success: false,
          error: "Invalid query.",
        });

        continue;
      }

      const cleanQuery = query.trim();

      const textEmbedding = await generateTextEmbedding(cleanQuery);

      if (!Array.isArray(textEmbedding) || textEmbedding.length !== 512) {
        comparisons.push({
          query: cleanQuery,
          success: false,
          error: "Invalid text embedding.",
        });

        continue;
      }

      const score = cosineSimilarity(media.embedding, textEmbedding);

      comparisons.push({
        query: cleanQuery,
        score,
        scorePercent: `${(score * 100).toFixed(2)}%`,
      });
    }

    // Highest similarity first
    comparisons.sort((a, b) => {
      if (typeof b.score !== "number") return -1;
      if (typeof a.score !== "number") return 1;

      return b.score - a.score;
    });

    res.status(200).json({
      success: true,

      diagnostic: true,

      image: {
        id: media._id,
        originalName: media.originalName,
        cloudinaryUrl: media.cloudinaryUrl,
        embeddingModel: media.embeddingModel || getEmbeddingModelName(),
        dimensions: media.embedding.length,
      },

      comparisons,
    });
  }),
);

// =====================================================
// DIAGNOSTIC: Direct Cosine vs MongoDB Vector Search
// Does NOT modify existing search/chat functionality.
// =====================================================

router.post(
  "/compare-vector-search",
  protect,
  asyncHandler(async (req, res) => {
    const { imageId, queries } = req.body;

    // Validate imageId
    if (!imageId || !mongoose.Types.ObjectId.isValid(imageId)) {
      res.status(400);
      throw new Error("A valid imageId is required.");
    }

    // Validate queries
    if (!Array.isArray(queries) || queries.length === 0) {
      res.status(400);
      throw new Error("queries must be a non-empty array.");
    }

    if (queries.length > 10) {
      res.status(400);
      throw new Error("Maximum 10 queries are allowed.");
    }

    // Get the selected image
    const media = await Media.findOne({
      _id: imageId,
      user: req.user._id,
    }).select("_id originalName cloudinaryUrl embedding embeddingModel");

    if (!media) {
      res.status(404);
      throw new Error("Media not found.");
    }

    if (!Array.isArray(media.embedding) || media.embedding.length !== 512) {
      res.status(400);
      throw new Error("Stored image embedding is missing or invalid.");
    }

    // -----------------------------------------------------
    // Cosine similarity helper
    // -----------------------------------------------------
    const cosineSimilarity = (a, b) => {
      if (a.length !== b.length) {
        throw new Error("Embedding dimensions do not match.");
      }

      let similarity = 0;

      for (let i = 0; i < a.length; i++) {
        similarity += a[i] * b[i];
      }

      return similarity;
    };

    const comparisons = [];

    // -----------------------------------------------------
    // Test each query
    // -----------------------------------------------------
    for (const query of queries) {
      if (typeof query !== "string" || !query.trim()) {
        continue;
      }

      const cleanQuery = query.trim();

      // Generate text embedding
      const queryEmbedding = await generateTextEmbedding(cleanQuery);

      if (!Array.isArray(queryEmbedding) || queryEmbedding.length !== 512) {
        continue;
      }

      // ---------------------------------------------------
      // 1. DIRECT COSINE SCORE
      // ---------------------------------------------------
      const directCosineScore = cosineSimilarity(
        media.embedding,
        queryEmbedding,
      );

      // ---------------------------------------------------
      // 2. MONGODB VECTOR SEARCH
      // Search only current user's media.
      // Then find the selected image.
      // ---------------------------------------------------
      const mongoResults = await Media.aggregate([
        {
          $vectorSearch: {
            index: "media_vector_index",
            path: "embedding",
            queryVector: queryEmbedding,

            numCandidates: 100,
            limit: 20,

            filter: {
              user: req.user._id,
            },
          },
        },
        {
          $project: {
            _id: 1,
            originalName: 1,
            cloudinaryUrl: 1,
            score: {
              $meta: "vectorSearchScore",
            },
          },
        },
      ]);

      // Find our selected image inside MongoDB results
      const mongoMatch = mongoResults.find(
        (item) => item._id.toString() === media._id.toString(),
      );

      comparisons.push({
        query: cleanQuery,

        directCosineScore,
        directCosinePercent: `${(directCosineScore * 100).toFixed(2)}%`,

        mongoVectorSearchScore: mongoMatch ? mongoMatch.score : null,

        mongoVectorSearchPercent: mongoMatch
          ? `${(mongoMatch.score * 100).toFixed(2)}%`
          : null,

        foundInMongoResults: Boolean(mongoMatch),

        mongoRank: mongoMatch
          ? mongoResults.findIndex(
              (item) => item._id.toString() === media._id.toString(),
            ) + 1
          : null,
      });
    }

    res.status(200).json({
      success: true,
      diagnostic: true,

      image: {
        id: media._id,
        originalName: media.originalName,
        cloudinaryUrl: media.cloudinaryUrl,
        embeddingModel: media.embeddingModel || getEmbeddingModelName(),
        dimensions: media.embedding.length,
      },

      comparisons,
    });
  }),
);
export default router;
