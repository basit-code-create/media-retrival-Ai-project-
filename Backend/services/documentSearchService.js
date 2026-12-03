import Media from "../models/Media.js";

import {
  generateTextEmbedding,
  getEmbeddingDimensions,
} from "./embeddingService.js";

// ============================================================
// CONFIGURATION
// ============================================================

const IMAGE_VECTOR_INDEX = "media_vector_index";

const CONTENT_VECTOR_INDEX =
  "media_content_vector_index";

const DEFAULT_CANDIDATE_LIMIT = 20;

const DEFAULT_RESULT_LIMIT = 5;

// ============================================================
// VECTOR SEARCH
// ============================================================

const searchVectorCandidates = async ({
  index,
  path,
  queryVector,
  userId,
  limit = DEFAULT_CANDIDATE_LIMIT,
}) => {
  if (!userId) {
    throw new Error(
      "Authenticated user ID is required for document search.",
    );
  }

  if (!Array.isArray(queryVector) || !queryVector.length) {
    throw new Error(
      "A valid query embedding is required.",
    );
  }

  return Media.aggregate([
    {
      $vectorSearch: {
        index,

        path,

        queryVector,

        numCandidates: 100,

        limit,

        filter: {
          user: userId,

          processingStatus: "completed",
        },
      },
    },

    {
      $addFields: {
        vectorScore: {
          $meta: "vectorSearchScore",
        },
      },
    },

    {
      $project: {
        _id: 1,

        originalName: 1,

        mimeType: 1,

        mediaType: 1,

        cloudinaryUrl: 1,

        width: 1,

        height: 1,

        description: 1,

        tags: 1,

        aiSummary: 1,

        extractedText: 1,

        aiDetails: 1,

        embeddingModel: 1,

        processingStatus: 1,

        createdAt: 1,

        vectorScore: 1,
      },
    },
  ]);
};

// ============================================================
// MERGE IMAGE + CONTENT RESULTS
// ============================================================

const mergeCandidates = (
  imageResults,
  contentResults,
  resultLimit = DEFAULT_RESULT_LIMIT,
) => {
  const merged = new Map();

  // ----------------------------------------------------------
  // IMAGE RESULTS
  // ----------------------------------------------------------

  for (const item of imageResults) {
    if (!item?._id) {
      continue;
    }

    merged.set(item._id.toString(), {
      ...item,

      imageScore:
        typeof item.vectorScore === "number"
          ? item.vectorScore
          : 0,

      contentScore: 0,
    });
  }

  // ----------------------------------------------------------
  // CONTENT RESULTS
  // ----------------------------------------------------------

  for (const item of contentResults) {
    if (!item?._id) {
      continue;
    }

    const id = item._id.toString();

    const existing = merged.get(id);

    if (existing) {
      existing.contentScore =
        typeof item.vectorScore === "number"
          ? item.vectorScore
          : 0;
    } else {
      merged.set(id, {
        ...item,

        imageScore: 0,

        contentScore:
          typeof item.vectorScore === "number"
            ? item.vectorScore
            : 0,
      });
    }
  }

  // ----------------------------------------------------------
  // HYBRID SCORE
  // ----------------------------------------------------------

  return [...merged.values()]
    .map((item) => {
      let hybridScore;

      if (
        item.imageScore > 0 &&
        item.contentScore > 0
      ) {
        hybridScore =
          0.45 * item.imageScore +
          0.55 * item.contentScore;
      } else if (item.contentScore > 0) {
        hybridScore = item.contentScore;
      } else {
        hybridScore = item.imageScore;
      }

      return {
        ...item,
        hybridScore,
      };
    })

    .sort(
      (a, b) =>
        b.hybridScore - a.hybridScore,
    )

    .slice(0, resultLimit);
};

// ============================================================
// MAIN DOCUMENT SEARCH
// ============================================================

/**
 * Search the authenticated user's uploaded media/documents.
 *
 * This service is intentionally isolated so both:
 *
 * 1. Existing RAG chat
 * 2. New AI agent
 *
 * can use the same retrieval logic.
 */
export const searchUserDocuments = async ({
  query,
  userId,
  limit = DEFAULT_RESULT_LIMIT,
   minScore = 0.6,
}) => {
  // ----------------------------------------------------------
  // VALIDATION
  // ----------------------------------------------------------

  if (
    typeof query !== "string" ||
    !query.trim()
  ) {
    throw new Error(
      "A valid document search query is required.",
    );
  }

  if (!userId) {
    throw new Error(
      "Authenticated user ID is required.",
    );
  }

  const normalizedLimit = Math.max(
    1,
    Math.min(
      DEFAULT_RESULT_LIMIT,
      Number(limit) || DEFAULT_RESULT_LIMIT,
    ),
  );

  // ----------------------------------------------------------
  // GENERATE QUERY EMBEDDING
  // ----------------------------------------------------------

  const queryEmbedding =
    await generateTextEmbedding(
      query.trim(),
    );

  // ----------------------------------------------------------
  // VERIFY EMBEDDING DIMENSION
  // ----------------------------------------------------------

  if (
    !Array.isArray(queryEmbedding) ||
    queryEmbedding.length !==
      getEmbeddingDimensions()
  ) {
    throw new Error(
      `Invalid query embedding. Expected ${getEmbeddingDimensions()} dimensions.`,
    );
  }

  // ----------------------------------------------------------
  // SEARCH BOTH INDEXES
  // ----------------------------------------------------------

  const [
    imageResults,
    contentResults,
  ] = await Promise.all([
    searchVectorCandidates({
      index: IMAGE_VECTOR_INDEX,

      path: "embedding",

      queryVector: queryEmbedding,

      userId,

      limit: DEFAULT_CANDIDATE_LIMIT,
    }),

    searchVectorCandidates({
      index: CONTENT_VECTOR_INDEX,

      path: "contentEmbedding",

      queryVector: queryEmbedding,

      userId,

      limit: DEFAULT_CANDIDATE_LIMIT,
    }),
  ]);

  // ----------------------------------------------------------
  // MERGE RESULTS
  // ----------------------------------------------------------

   const results = mergeCandidates(
    imageResults,
    contentResults,
    DEFAULT_CANDIDATE_LIMIT, // get more candidates before filtering
  )
     const filteredResults = results
    .filter((item) => item.hybridScore >= minScore)
    .slice(0, normalizedLimit);

  return filteredResults.map((item) => ({
    id: item._id?.toString() || "",

    originalName:
      typeof item.originalName === "string"
        ? item.originalName
        : "",

    mimeType:
      typeof item.mimeType === "string"
        ? item.mimeType
        : "",

    mediaType:
      typeof item.mediaType === "string"
        ? item.mediaType
        : "",

    cloudinaryUrl:
      typeof item.cloudinaryUrl === "string"
        ? item.cloudinaryUrl
        : "",

    description:
      typeof item.description === "string"
        ? item.description
        : "",

    aiSummary:
      typeof item.aiSummary === "string"
        ? item.aiSummary
        : "",

    extractedText:
      typeof item.extractedText === "string"
        ? item.extractedText
        : "",

    tags:
      Array.isArray(item.tags)
        ? item.tags
        : [],

    aiDetails:
      item.aiDetails || {},

    imageScore:
      typeof item.imageScore === "number"
        ? item.imageScore
        : 0,

    contentScore:
      typeof item.contentScore === "number"
        ? item.contentScore
        : 0,

    hybridScore:
      typeof item.hybridScore === "number"
        ? item.hybridScore
        : 0,

    createdAt:
      item.createdAt || null,
  }));
};

// ============================================================
// EXPORT HYBRID MERGER
// ============================================================

export {
  mergeCandidates,
};




// ============================================================
// LIST ALL USER MEDIA (no query — for "show me everything")
// ============================================================

export const listUserMedia = async ({ userId, limit =100  }) => {
  if (!userId) {
    throw new Error("Authenticated user ID is required.");
  }

  const normalizedLimit = Math.max(1, Math.min(100 , Number(limit) || 100 ));

  const media = await Media.find({
    user: userId,
    processingStatus: "completed",
  })
    .select(
      "_id originalName cloudinaryUrl aiSummary description tags createdAt",
    )
    .sort({ createdAt: -1 })
    .limit(normalizedLimit)
    .lean();

  return media.map((item) => ({
    id: item._id?.toString() || "",
    originalName: item.originalName || "",
    cloudinaryUrl: item.cloudinaryUrl || "",
    aiSummary: item.aiSummary || item.description || "",
    tags: Array.isArray(item.tags) ? item.tags : [],
    createdAt: item.createdAt || null,
  }));
};



// ============================================================
// EXACT MEDIA LOOKUP (single item, no fuzzy ranking)
// ============================================================

export const findExactMedia = async ({ userId, name, tag, id }) => {
  if (!userId) {
    throw new Error("Authenticated user ID is required.");
  }

  const query = { user: userId, processingStatus: "completed" };

  if (id) {
    query._id = id;
  } else if (name) {
    query.originalName = { $regex: `^${name.trim()}$`, $options: "i" };
  } else if (tag) {
    query.tags = { $regex: `^${tag.trim()}$`, $options: "i" };
  } else {
    return null;
  }

  const item = await Media.findOne(query)
    .select(
      "_id originalName cloudinaryUrl aiSummary description tags aiDetails extractedText createdAt",
    )
    .lean();

  return item || null;
};