// import asyncHandler from "express-async-handler";

// import Media from "../models/Media.js";

// import {
//   uploadToCloudinary,
//   deleteFromCloudinary,
// } from "../services/cloudinaryService.js";

// import {
//   generateImageEmbedding,
//   generateTextEmbedding,
//   generateContentEmbedding,
//   getEmbeddingModelName,
//   getEmbeddingDimensions,
// } from "../services/embeddingService.js";

// import {
//   analyzeImageWithGroq,
//   buildMediaKnowledgeText,
//   rerankMediaResultsWithGroq,
// } from "../services/groqService.js";


// import { ingestImage } from "../services/mediaIngestService.js";

// import {
//   cacheGet,
//   cacheSet,
//   buildKey,
//   hashKey,
//   invalidateUserMedia,
// } from "../utils/cache.js";

// const VECTOR_INDEX = "media_vector_index";
// const CONTENT_VECTOR_INDEX = "media_content_vector_index";
// const MAX_CANDIDATES = 20;
// const MAX_RESULTS = 5;


// const SEARCH_CACHE_TTL = 60 * 10;   // 10 minutes
// const MEDIA_LIST_CACHE_TTL = 60 * 5; // 5 minutes
// const emptyAiMetadata = () => ({
//   documentType: "image",
//   summary: "",
//   extractedText: "",
//   scene: "",
//   objects: [],
//   people: [],
//   animals: [],
//   colors: [],
//   actions: [],
//   locations: [],
//   skills: [],
//   education: [],
//   experience: [],
//   projects: [],
//   certifications: [],
//   technologies: [],
//   contactInfo: [],
//   dates: [],
//   keyFacts: [],
//   tags: [],
// });

// const projectMediaFields = {
//   _id: 1,
//   originalName: 1,
//   mimeType: 1,
//   fileSize: 1,
//   mediaType: 1,
//   cloudinaryUrl: 1,
//   width: 1,
//   height: 1,
//   description: 1,
//   tags: 1,
//   aiSummary: 1,
//   extractedText: 1,
//   aiDetails: 1,
//   embeddingModel: 1,
//   processingStatus: 1,
//   createdAt: 1,
// };

// const searchByEmbedding = async ({
//   index,
//   path,
//   queryVector,
//   userId,
//   limit = MAX_CANDIDATES,
// }) => {
//   return Media.aggregate([
//     {
//       $vectorSearch: {
//         index,
//         path,
//         queryVector,
//         numCandidates: Math.max(100, limit * 5),
//         limit,
//         filter: {
//           user: userId,
//           processingStatus: "completed",
//         },
//       },
//     },
//     {
//       $addFields: {
//         vectorScore: {
//           $meta: "vectorSearchScore",
//         },
//       },
//     },
//     {
//       $project: {
//         ...projectMediaFields,
//         vectorScore: 1,
//       },
//     },
//   ]);
// };

// const mergeHybridResults = (imageResults, contentResults) => {
//   const merged = new Map();

//   for (const item of imageResults) {
//     const id = item._id.toString();

//     merged.set(id, {
//       ...item,
//       imageScore: typeof item.vectorScore === "number" ? item.vectorScore : 0,
//       contentScore: 0,
//     });
//   }

//   for (const item of contentResults) {
//     const id = item._id.toString();
//     const existing = merged.get(id);

//     if (existing) {
//       existing.contentScore =
//         typeof item.vectorScore === "number" ? item.vectorScore : 0;
//     } else {
//       merged.set(id, {
//         ...item,
//         imageScore: 0,
//         contentScore:
//           typeof item.vectorScore === "number" ? item.vectorScore : 0,
//       });
//     }
//   }

//   return [...merged.values()]
//     .map((item) => {
//       const hasImage = item.imageScore > 0;
//       const hasContent = item.contentScore > 0;

//       let hybridScore = 0;

//       if (hasImage && hasContent) {
//         hybridScore = 0.45 * item.imageScore + 0.55 * item.contentScore;
//       } else if (hasContent) {
//         hybridScore = item.contentScore;
//       } else {
//         hybridScore = item.imageScore;
//       }

//       return {
//         ...item,
//         hybridScore,
//       };
//     })
//     .sort((a, b) => b.hybridScore - a.hybridScore)
//     .slice(0, MAX_CANDIDATES);
// };

// /**
//  * POST /api/media
//  */
// // const uploadMedia = asyncHandler(async (req, res) => {
// //   if (!req.user?._id) {
// //     res.status(401);
// //     throw new Error("Unauthorized. Please login first.");
// //   }

// //   if (!req.file) {
// //     res.status(400);
// //     throw new Error("Please select an image to upload.");
// //   }

// //   const userId = req.user._id;
// //   let cloudinaryResult = null;

// //   try {
// //     cloudinaryResult = await uploadToCloudinary(req.file.buffer, {
// //       folder: `ai-media-retrieval/${userId}`,
// //     });

// //     if (!cloudinaryResult?.secureUrl) {
// //       throw new Error("Cloudinary upload failed.");
// //     }

// //     const media = await Media.create({
// //       user: userId,
// //       originalName: req.file.originalname,
// //       mimeType: req.file.mimetype,
// //       fileSize: req.file.size,
// //       cloudinaryPublicId: cloudinaryResult.publicId,
// //       cloudinaryUrl: cloudinaryResult.secureUrl,
// //       mediaType: "image",
// //       width: cloudinaryResult.width,
// //       height: cloudinaryResult.height,

// //       embedding: [],
// //       contentEmbedding: [],
// //       embeddingModel: getEmbeddingModelName(),

// //       aiSummary: "",
// //       extractedText: "",
// //       aiDetails: {},
// //       description: "AI analysis is processing in the background...",
// //       tags: [],

// //       processingStatus: "pending",
// //       processingError: null,
// //     });

// //     res.status(201).json({
// //       success: true,
// //       message:
// //         "Image uploaded successfully. AI analysis and indexing are running in the background.",
// //       media: {
// //         id: media._id,
// //         originalName: media.originalName,
// //         mimeType: media.mimeType,
// //         fileSize: media.fileSize,
// //         mediaType: media.mediaType,
// //         cloudinaryUrl: media.cloudinaryUrl,
// //         width: media.width,
// //         height: media.height,
// //         description: media.description,
// //         tags: media.tags,
// //         aiSummary: media.aiSummary,
// //         extractedText: media.extractedText,
// //         processingStatus: media.processingStatus,
// //         createdAt: media.createdAt,
// //       },
// //     });

// //     // setImmediate(async () => {
// //     //   media.processingStatus = "processing";
// //     //   await media.save();

// //     //   try {
// //     //     console.log(
// //     //       `[Background AI]: Processing media ${media._id} with CLIP ${getEmbeddingDimensions()}-d + Groq Vision`,
// //     //     );

// //     //     // Image embedding and visual/document analysis are independent.
// //     //     const [imageEmbedding, aiMetadata] = await Promise.all([
// //     //       generateImageEmbedding(cloudinaryResult.secureUrl),
// //     //       analyzeImageWithGroq(cloudinaryResult.secureUrl),
// //     //     ]);

// //     //     if (imageEmbedding.length !== getEmbeddingDimensions()) {
// //     //       throw new Error(
// //     //         `Invalid image embedding dimension. Expected ${getEmbeddingDimensions()}.`,
// //     //       );
// //     //     }

// //     //     const knowledgeText = buildMediaKnowledgeText(aiMetadata);

// //     //     const contentEmbedding = knowledgeText
// //     //       ? await generateContentEmbedding(knowledgeText)
// //     //       : [];

// //     //     if (
// //     //       contentEmbedding.length > 0 &&
// //     //       contentEmbedding.length !== getEmbeddingDimensions()
// //     //     ) {
// //     //       throw new Error(
// //     //         `Invalid content embedding dimension. Expected ${getEmbeddingDimensions()}.`,
// //     //       );
// //     //     }

// //     //     media.embedding = imageEmbedding;
// //     //     media.contentEmbedding = contentEmbedding;

// //     //     media.aiSummary = aiMetadata.summary || "";
// //     //     media.extractedText = aiMetadata.extractedText || "";
// //     //     media.aiDetails = {
// //     //       ...aiMetadata,
// //     //       knowledgeText,
// //     //     };

// //     //     // Keep old fields useful for compatibility.
// //     //     media.description = aiMetadata.summary || aiMetadata.scene || "";
// //     //     media.tags = aiMetadata.tags || [];

// //     //     media.processingStatus = "completed";
// //     //     media.processingError = null;

// //     //     await media.save();

// //     //     console.log(
// //     //       `[Background AI]: Media ${media._id} indexed successfully.`,
// //     //     );
// //     //   } catch (bgError) {
// //     //     console.error(`[Background AI Processing Error]: ${bgError.message}`);

// //     //     media.processingStatus = "failed";
// //     //     media.processingError = bgError.message;

// //     //     await media.save();
// //     //   }
// //     // });
// //     setImmediate(async () => {
// //       media.processingStatus = "processing";
// //       await media.save();

// //       try {
// //         console.log(
// //           `[Background AI]: Processing media ${media._id} with CLIP ${getEmbeddingDimensions()}-d + Groq Vision`,
// //         );

// //         // 🛠️ Add a brief 1.5s buffer to let Cloudinary CDN fully propagate the asset globally
// //         await new Promise((resolve) => setTimeout(resolve, 1500));

// //         // Image embedding and visual/document analysis are independent.
// //         const [imageEmbedding, aiMetadata] = await Promise.all([
// //           generateImageEmbedding(cloudinaryResult.secureUrl),
// //           analyzeImageWithGroq(cloudinaryResult.secureUrl),
// //         ]);

// //         if (imageEmbedding.length !== getEmbeddingDimensions()) {
// //           throw new Error(
// //             `Invalid image embedding dimension. Expected ${getEmbeddingDimensions()}.`,
// //           );
// //         }

// //         const knowledgeText = buildMediaKnowledgeText(aiMetadata);

// //         const contentEmbedding = knowledgeText
// //           ? await generateContentEmbedding(knowledgeText)
// //           : [];

// //         if (
// //           contentEmbedding.length > 0 &&
// //           contentEmbedding.length !== getEmbeddingDimensions()
// //         ) {
// //           throw new Error(
// //             `Invalid content embedding dimension. Expected ${getEmbeddingDimensions()}.`,
// //           );
// //         }

// //         media.embedding = imageEmbedding;
// //         media.contentEmbedding = contentEmbedding;

// //         media.aiSummary = aiMetadata.summary || "";
// //         media.extractedText = aiMetadata.extractedText || "";
// //         media.aiDetails = {
// //           ...aiMetadata,
// //           knowledgeText,
// //         };

// //         media.description = aiMetadata.summary || aiMetadata.scene || "";
// //         media.tags = aiMetadata.tags || [];

// //         media.processingStatus = "completed";
// //         media.processingError = null;

// //         await media.save();

// //         console.log(
// //           `[Background AI]: Media ${media._id} indexed successfully.`,
// //         );
// //       } catch (bgError) {
// //         console.error(`[Background AI Processing Error]: ${bgError.message}`);

// //         media.processingStatus = "failed";
// //         media.processingError = bgError.message;

// //         await media.save();
// //       }
// //     });
// //   } catch (error) {
// //     if (cloudinaryResult?.publicId) {
// //       try {
// //         await deleteFromCloudinary(cloudinaryResult.publicId);
// //       } catch (cleanupError) {
// //         console.error(`[Cloudinary Cleanup Error]: ${cleanupError.message}`);
// //       }
// //     }

// //     console.error(`[Media Upload Error]: ${error.message}`);
// //     res.status(500);
// //     throw error;
// //   }
// // });


// /**
//  * POST /api/media
//  *
//  * Thin wrapper. Real work lives in services/mediaIngestService.js
//  * so the MCP upload endpoint can share the same pipeline.
//  */
// // const uploadMedia = asyncHandler(async (req, res) => {
// //   if (!req.user?._id) {
// //     res.status(401);
// //     throw new Error("Unauthorized. Please login first.");
// //   }

// //   if (!req.file) {
// //     res.status(400);
// //     throw new Error("Please select an image to upload.");
// //   }

// //   try {
// //     const media = await ingestImage({
// //       userId: req.user._id,
// //       buffer: req.file.buffer,
// //       originalName: req.file.originalname,
// //     });

// //     res.status(201).json({
// //       success: true,
// //       message:
// //         "Image uploaded successfully. AI analysis and indexing are running in the background.",
// //       media: {
// //         id: media._id,
// //         originalName: media.originalName,
// //         mimeType: media.mimeType,
// //         fileSize: media.fileSize,
// //         mediaType: media.mediaType,
// //         cloudinaryUrl: media.cloudinaryUrl,
// //         width: media.width,
// //         height: media.height,
// //         description: media.description,
// //         tags: media.tags,
// //         aiSummary: media.aiSummary,
// //         extractedText: media.extractedText,
// //         processingStatus: media.processingStatus,
// //         createdAt: media.createdAt,
// //       },
// //     });
// //   } catch (error) {
// //     console.error(`[Media Upload Error]: ${error.message}`);

// //     const isClientError =
// //       /Unsupported file|exceeds|empty|required/i.test(error.message);

// //     res.status(isClientError ? 400 : 500);
// //     throw error;
// //   }
// // });
// const uploadMedia = asyncHandler(async (req, res) => {
//   if (!req.user?._id) {
//     res.status(401);
//     throw new Error("Unauthorized. Please login first.");
//   }

//   if (!req.file) {
//     res.status(400);
//     throw new Error("Please select an image to upload.");
//   }

//   try {
//     const media = await ingestImage({
//       userId: req.user._id,
//       buffer: req.file.buffer,
//       originalName: req.file.originalname,
//     });

//     // 🧹 INVALIDATE user's caches
//     await invalidateUserMedia(String(req.user._id));

//     res.status(201).json({
//       success: true,
//       message:
//         "Image uploaded successfully. AI analysis and indexing are running in the background.",
//       media: {
//         id: media._id,
//         originalName: media.originalName,
//         mimeType: media.mimeType,
//         fileSize: media.fileSize,
//         mediaType: media.mediaType,
//         cloudinaryUrl: media.cloudinaryUrl,
//         width: media.width,
//         height: media.height,
//         description: media.description,
//         tags: media.tags,
//         aiSummary: media.aiSummary,
//         extractedText: media.extractedText,
//         processingStatus: media.processingStatus,
//         createdAt: media.createdAt,
//       },
//     });
//   } catch (error) {
//     console.error(`[Media Upload Error]: ${error.message}`);

//     const isClientError =
//       /Unsupported file|exceeds|empty|required/i.test(error.message);

//     res.status(isClientError ? 400 : 500);
//     throw error;
//   }
// });
// /**
//  * 
//  * POST /api/media/search
//  */
// // const searchMedia = asyncHandler(async (req, res) => {
// //   if (!req.user?._id) {
// //     res.status(401);
// //     throw new Error("Unauthorized. Please login first.");
// //   }

// //   const { query } = req.body;

// //   if (!query || typeof query !== "string") {
// //     res.status(400);
// //     throw new Error("Search query is required.");
// //   }

// //   const cleanQuery = query.trim();

// //   if (!cleanQuery) {
// //     res.status(400);
// //     throw new Error("Search query cannot be empty.");
// //   }

// //   if (cleanQuery.length > 200) {
// //     res.status(400);
// //     throw new Error("Search query cannot exceed 200 characters.");
// //   }

// //   const queryEmbedding = await generateTextEmbedding(cleanQuery);

// //   if (queryEmbedding.length !== getEmbeddingDimensions()) {
// //     res.status(500);
// //     throw new Error("Invalid query embedding generated.");
// //   }

// //   const [imageResults, contentResults] = await Promise.all([
// //     searchByEmbedding({
// //       index: VECTOR_INDEX,
// //       path: "embedding",
// //       queryVector: queryEmbedding,
// //       userId: req.user._id,
// //     }),
// //     searchByEmbedding({
// //       index: CONTENT_VECTOR_INDEX,
// //       path: "contentEmbedding",
// //       queryVector: queryEmbedding,
// //       userId: req.user._id,
// //     }).catch((error) => {
// //       console.error(`[Content Vector Search Error]: ${error.message}`);
// //       return [];
// //     }),
// //   ]);

// //   const hybridCandidates = mergeHybridResults(imageResults, contentResults);

// //   let rerankedResults = hybridCandidates;

// //   if (hybridCandidates.length > 0) {
// //     try {
// //       rerankedResults = await rerankMediaResultsWithGroq(
// //         cleanQuery,
// //         hybridCandidates,
// //       );
// //     } catch (groqError) {
// //       console.error(`[Groq Reranking Error]: ${groqError.message}`);
// //     }
// //   }

// //   const scored = rerankedResults
// //     .map((item) => {
// //       const hybridScore =
// //         typeof item.hybridScore === "number" ? item.hybridScore : 0;

// //       const groqScore =
// //         typeof item.groqRelevance === "number"
// //           ? Math.max(0, Math.min(1, item.groqRelevance))
// //           : null;

// //       const finalScore =
// //         groqScore !== null
// //           ? 0.65 * groqScore + 0.35 * hybridScore
// //           : hybridScore;

// //       return {
// //         ...item,
// //         finalScore,
// //       };
// //     })
// //     .sort((a, b) => b.finalScore - a.finalScore);

// //   // Search endpoint remains retrieval-focused.
// //   // 0.60 is a conservative final gate; Groq can still assign 0.
// //   const MIN_FINAL_SCORE = 0.6;

// //   const rankedResults = scored
// //     .filter((item) => item.finalScore >= MIN_FINAL_SCORE)
// //     .slice(0, MAX_RESULTS)
// //     .map((item, index) => ({
// //       ...item,
// //       rank: index + 1,
// //     }));

// //   res.status(200).json({
// //     success: true,
// //     message: rankedResults.length
// //       ? "Semantic media search completed successfully."
// //       : "No sufficiently relevant media found.",
// //     query: cleanQuery,
// //     dimensions: getEmbeddingDimensions(),
// //     count: rankedResults.length,
// //     results: rankedResults,
// //   });
// // });


// const searchMedia = asyncHandler(async (req, res) => {
//   if (!req.user?._id) {
//     res.status(401);
//     throw new Error("Unauthorized. Please login first.");
//   }

//   const { query } = req.body;

//   if (!query || typeof query !== "string") {
//     res.status(400);
//     throw new Error("Search query is required.");
//   }

//   const cleanQuery = query.trim();

//   if (!cleanQuery) {
//     res.status(400);
//     throw new Error("Search query cannot be empty.");
//   }

//   if (cleanQuery.length > 200) {
//     res.status(400);
//     throw new Error("Search query cannot exceed 200 characters.");
//   }

//   // ── CACHE LAYER ─────────────────────────────────────────
//   const cacheKey = buildKey(
//     "search",
//     String(req.user._id),
//     hashKey(cleanQuery),
//   );

//   const cached = await cacheGet(cacheKey);

//   if (cached) {
//     console.log(`[Cache HIT] Search: "${cleanQuery}"`);
//     return res.status(200).json({
//       ...cached,
//       cache: "hit",
//     });
//   }

//   console.log(`[Cache MISS] Search: "${cleanQuery}"`);

//   const queryEmbedding = await generateTextEmbedding(cleanQuery);

//   if (queryEmbedding.length !== getEmbeddingDimensions()) {
//     res.status(500);
//     throw new Error("Invalid query embedding generated.");
//   }

//   const [imageResults, contentResults] = await Promise.all([
//     searchByEmbedding({
//       index: VECTOR_INDEX,
//       path: "embedding",
//       queryVector: queryEmbedding,
//       userId: req.user._id,
//     }),
//     searchByEmbedding({
//       index: CONTENT_VECTOR_INDEX,
//       path: "contentEmbedding",
//       queryVector: queryEmbedding,
//       userId: req.user._id,
//     }).catch((error) => {
//       console.error(`[Content Vector Search Error]: ${error.message}`);
//       return [];
//     }),
//   ]);

//   const hybridCandidates = mergeHybridResults(imageResults, contentResults);

//   let rerankedResults = hybridCandidates;

//   if (hybridCandidates.length > 0) {
//     try {
//       rerankedResults = await rerankMediaResultsWithGroq(
//         cleanQuery,
//         hybridCandidates,
//       );
//     } catch (groqError) {
//       console.error(`[Groq Reranking Error]: ${groqError.message}`);
//     }
//   }

//   const scored = rerankedResults
//     .map((item) => {
//       const hybridScore =
//         typeof item.hybridScore === "number" ? item.hybridScore : 0;

//       const groqScore =
//         typeof item.groqRelevance === "number"
//           ? Math.max(0, Math.min(1, item.groqRelevance))
//           : null;

//       const finalScore =
//         groqScore !== null
//           ? 0.65 * groqScore + 0.35 * hybridScore
//           : hybridScore;

//       return {
//         ...item,
//         finalScore,
//       };
//     })
//     .sort((a, b) => b.finalScore - a.finalScore);

//   const MIN_FINAL_SCORE = 0.6;

//   const rankedResults = scored
//     .filter((item) => item.finalScore >= MIN_FINAL_SCORE)
//     .slice(0, MAX_RESULTS)
//     .map((item, index) => ({
//       ...item,
//       rank: index + 1,
//     }));

//   const response = {
//     success: true,
//     message: rankedResults.length
//       ? "Semantic media search completed successfully."
//       : "No sufficiently relevant media found.",
//     query: cleanQuery,
//     dimensions: getEmbeddingDimensions(),
//     count: rankedResults.length,
//     results: rankedResults,
//   };

//   // ── STORE IN CACHE ─────────────────────────────────────
//   await cacheSet(cacheKey, response, SEARCH_CACHE_TTL);

//   res.status(200).json({
//     ...response,
//     cache: "miss",
//   });
// });
// /**
//  * GET /api/media
//  */
// // const getMedia = asyncHandler(async (req, res) => {
// //   if (!req.user?._id) {
// //     res.status(401);
// //     throw new Error("Unauthorized. Please login first.");
// //   }

// //   const media = await Media.find({
// //     user: req.user._id,
// //   })
// //     .select(
// //       [
// //         "_id",
// //         "originalName",
// //         "mimeType",
// //         "fileSize",
// //         "mediaType",
// //         "cloudinaryUrl",
// //         "width",
// //         "height",
// //         "description",
// //         "tags",
// //         "aiSummary",
// //         "extractedText",
// //         "aiDetails",
// //         "embeddingModel",
// //         "processingStatus",
// //         "processingError",
// //         "createdAt",
// //       ].join(" "),
// //     )
// //     .sort({
// //       createdAt: -1,
// //     });

// //   res.status(200).json({
// //     success: true,
// //     count: media.length,
// //     media,
// //   });
// // });
// const getMedia = asyncHandler(async (req, res) => {
//   if (!req.user?._id) {
//     res.status(401);
//     throw new Error("Unauthorized. Please login first.");
//   }

//   const cacheKey = buildKey("media", "list", String(req.user._id));

//   // ── CACHE LAYER ─────────────────────────────────────────
//   const cached = await cacheGet(cacheKey);

//   if (cached) {
//     console.log(`[Cache HIT] Media list for user ${req.user._id}`);
//     return res.status(200).json({
//       ...cached,
//       cache: "hit",
//     });
//   }

//   console.log(`[Cache MISS] Media list for user ${req.user._id}`);

//   const media = await Media.find({
//     user: req.user._id,
//   })
//     .select(
//       [
//         "_id",
//         "originalName",
//         "mimeType",
//         "fileSize",
//         "mediaType",
//         "cloudinaryUrl",
//         "width",
//         "height",
//         "description",
//         "tags",
//         "aiSummary",
//         "extractedText",
//         "aiDetails",
//         "embeddingModel",
//         "processingStatus",
//         "processingError",
//         "createdAt",
//       ].join(" "),
//     )
//     .sort({
//       createdAt: -1,
//     })
//     .lean();

//   const response = {
//     success: true,
//     count: media.length,
//     media,
//   };

//   await cacheSet(cacheKey, response, MEDIA_LIST_CACHE_TTL);

//   res.status(200).json({
//     ...response,
//     cache: "miss",
//   });
// });
// /**
//  * DELETE /api/media/:id
//  */
// // const deleteMedia = asyncHandler(async (req, res) => {
// //   if (!req.user?._id) {
// //     res.status(401);
// //     throw new Error("Unauthorized. Please login first.");
// //   }

// //   const { id } = req.params;

// //   const media = await Media.findOne({
// //     _id: id,
// //     user: req.user._id,
// //   });

// //   if (!media) {
// //     res.status(404);
// //     throw new Error("Media not found.");
// //   }

// //   try {
// //     if (media.cloudinaryPublicId) {
// //       await deleteFromCloudinary(media.cloudinaryPublicId);
// //     }

// //     await Media.deleteOne({
// //       _id: media._id,
// //     });

// //     res.status(200).json({
// //       success: true,
// //       message: "Media deleted successfully.",
// //       id: media._id,
// //     });
// //   } catch (error) {
// //     console.error(`[Media Delete Error]: ${error.message}`);
// //     throw error;
// //   }
// // });


// const deleteMedia = asyncHandler(async (req, res) => {
//   if (!req.user?._id) {
//     res.status(401);
//     throw new Error("Unauthorized. Please login first.");
//   }

//   const { id } = req.params;

//   const media = await Media.findOne({
//     _id: id,
//     user: req.user._id,
//   });

//   if (!media) {
//     res.status(404);
//     throw new Error("Media not found.");
//   }

//   try {
//     if (media.cloudinaryPublicId) {
//       await deleteFromCloudinary(media.cloudinaryPublicId);
//     }

//     await Media.deleteOne({
//       _id: media._id,
//     });

//     // 🧹 INVALIDATE user's caches
//     await invalidateUserMedia(String(req.user._id));

//     res.status(200).json({
//       success: true,
//       message: "Media deleted successfully.",
//       id: media._id,
//     });
//   } catch (error) {
//     console.error(`[Media Delete Error]: ${error.message}`);
//     throw error;
//   }
// });
// export { uploadMedia, searchMedia, getMedia, deleteMedia };


import asyncHandler from "express-async-handler";

import Media from "../models/Media.js";

import { deleteFromCloudinary } from "../services/cloudinaryService.js";

import {
  generateTextEmbedding,
  getEmbeddingDimensions,
} from "../services/embeddingService.js";

import { rerankMediaResultsWithGroq } from "../services/groqService.js";

import { ingestImage } from "../services/mediaIngestService.js";

import {
  cacheGet,
  cacheSet,
  buildKey,
  hashKey,
  getVersion,
  normalizeQuery,
  invalidateUserMedia,
} from "../utils/cache.js";

const VECTOR_INDEX = "media_vector_index";
const CONTENT_VECTOR_INDEX = "media_content_vector_index";
const MAX_CANDIDATES = 20;
const MAX_RESULTS = 5;

const SEARCH_CACHE_TTL = 60 * 10; // 10 minutes
const MEDIA_LIST_CACHE_TTL = 60 * 5; // 5 minutes

const projectMediaFields = {
  _id: 1,
  originalName: 1,
  mimeType: 1,
  fileSize: 1,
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
};

const searchByEmbedding = async ({
  index,
  path,
  queryVector,
  userId,
  limit = MAX_CANDIDATES,
}) => {
  return Media.aggregate([
    {
      $vectorSearch: {
        index,
        path,
        queryVector,
        numCandidates: Math.max(100, limit * 5),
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
        ...projectMediaFields,
        vectorScore: 1,
      },
    },
  ]);
};

const mergeHybridResults = (imageResults, contentResults) => {
  const merged = new Map();

  for (const item of imageResults) {
    const id = item._id.toString();

    merged.set(id, {
      ...item,
      imageScore: typeof item.vectorScore === "number" ? item.vectorScore : 0,
      contentScore: 0,
    });
  }

  for (const item of contentResults) {
    const id = item._id.toString();
    const existing = merged.get(id);

    if (existing) {
      existing.contentScore =
        typeof item.vectorScore === "number" ? item.vectorScore : 0;
    } else {
      merged.set(id, {
        ...item,
        imageScore: 0,
        contentScore:
          typeof item.vectorScore === "number" ? item.vectorScore : 0,
      });
    }
  }

  return [...merged.values()]
    .map((item) => {
      const hasImage = item.imageScore > 0;
      const hasContent = item.contentScore > 0;

      let hybridScore = 0;

      if (hasImage && hasContent) {
        hybridScore = 0.45 * item.imageScore + 0.55 * item.contentScore;
      } else if (hasContent) {
        hybridScore = item.contentScore;
      } else {
        hybridScore = item.imageScore;
      }

      return {
        ...item,
        hybridScore,
      };
    })
    .sort((a, b) => b.hybridScore - a.hybridScore)
    .slice(0, MAX_CANDIDATES);
};

/**
 * POST /api/media
 *
 * Thin wrapper. Real work lives in services/mediaIngestService.js
 * so the MCP upload endpoint can share the same pipeline.
 */
const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  if (!req.file) {
    res.status(400);
    throw new Error("Please select an image to upload.");
  }

  try {
    const media = await ingestImage({
      userId: req.user._id,
      buffer: req.file.buffer,
      originalName: req.file.originalname,
    });

    // Bump version so the list shows the new (pending) item immediately.
    // The worker bumps again when AI indexing finishes.
    await invalidateUserMedia(String(req.user._id));

    res.status(201).json({
      success: true,
      message:
        "Image uploaded successfully. AI analysis and indexing are running in the background.",
      media: {
        id: media._id,
        originalName: media.originalName,
        mimeType: media.mimeType,
        fileSize: media.fileSize,
        mediaType: media.mediaType,
        cloudinaryUrl: media.cloudinaryUrl,
        width: media.width,
        height: media.height,
        description: media.description,
        tags: media.tags,
        aiSummary: media.aiSummary,
        extractedText: media.extractedText,
        processingStatus: media.processingStatus,
        createdAt: media.createdAt,
      },
    });
  } catch (error) {
    console.error(`[Media Upload Error]: ${error.message}`);

    const isClientError = /Unsupported file|exceeds|empty|required/i.test(
      error.message,
    );

    res.status(isClientError ? 400 : 500);
    throw error;
  }
});

/**
 * POST /api/media/search
 */
const searchMedia = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const { query } = req.body;

  if (!query || typeof query !== "string") {
    res.status(400);
    throw new Error("Search query is required.");
  }

  const cleanQuery = query.trim();

  if (!cleanQuery) {
    res.status(400);
    throw new Error("Search query cannot be empty.");
  }

  if (cleanQuery.length > 200) {
    res.status(400);
    throw new Error("Search query cannot exceed 200 characters.");
  }

  // ── CACHE LAYER (version-token key) ─────────────────────
  const uid = String(req.user._id);
  const ver = await getVersion(`media:${uid}`);
  const cacheKey = buildKey(
    "search",
    uid,
    ver,
    hashKey(normalizeQuery(cleanQuery)),
  );

  const cached = await cacheGet(cacheKey,60);

  if (cached) {
    return res.status(200).json({
      ...cached,
      cache: "hit",
    });
  }

  const queryEmbedding = await generateTextEmbedding(cleanQuery);

  if (queryEmbedding.length !== getEmbeddingDimensions()) {
    res.status(500);
    throw new Error("Invalid query embedding generated.");
  }

  const [imageResults, contentResults] = await Promise.all([
    searchByEmbedding({
      index: VECTOR_INDEX,
      path: "embedding",
      queryVector: queryEmbedding,
      userId: req.user._id,
    }),
    searchByEmbedding({
      index: CONTENT_VECTOR_INDEX,
      path: "contentEmbedding",
      queryVector: queryEmbedding,
      userId: req.user._id,
    }).catch((error) => {
      console.error(`[Content Vector Search Error]: ${error.message}`);
      return [];
    }),
  ]);

  const hybridCandidates = mergeHybridResults(imageResults, contentResults);

  let rerankedResults = hybridCandidates;

  if (hybridCandidates.length > 0) {
    try {
      rerankedResults = await rerankMediaResultsWithGroq(
        cleanQuery,
        hybridCandidates,
      );
    } catch (groqError) {
      console.error(`[Groq Reranking Error]: ${groqError.message}`);
    }
  }

  const scored = rerankedResults
    .map((item) => {
      const hybridScore =
        typeof item.hybridScore === "number" ? item.hybridScore : 0;

      const groqScore =
        typeof item.groqRelevance === "number"
          ? Math.max(0, Math.min(1, item.groqRelevance))
          : null;

      const finalScore =
        groqScore !== null
          ? 0.65 * groqScore + 0.35 * hybridScore
          : hybridScore;

      return {
        ...item,
        finalScore,
      };
    })
    .sort((a, b) => b.finalScore - a.finalScore);

  const MIN_FINAL_SCORE = 0.6;

  const rankedResults = scored
    .filter((item) => item.finalScore >= MIN_FINAL_SCORE)
    .slice(0, MAX_RESULTS)
    .map((item, index) => ({
      ...item,
      rank: index + 1,
    }));

  const response = {
    success: true,
    message: rankedResults.length
      ? "Semantic media search completed successfully."
      : "No sufficiently relevant media found.",
    query: cleanQuery,
    dimensions: getEmbeddingDimensions(),
    count: rankedResults.length,
    results: rankedResults,
  };

  // Not awaited: user does not wait for Redis write.
  // Written under the version we READ at the start, so if an
  // invalidation happened meanwhile, this stale entry is never read.
  cacheSet(cacheKey, response, SEARCH_CACHE_TTL,60);

  res.status(200).json({
    ...response,
    cache: "miss",
  });
});

/**
 * GET /api/media
 */
const getMedia = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const uid = String(req.user._id);
  const ver = await getVersion(`media:${uid}`);
  const cacheKey = buildKey("media", "list", uid, ver);

  const cached = await cacheGet(cacheKey, 60);

  if (cached) {
    return res.status(200).json({
      ...cached,
      cache: "hit",
    });
  }

  const media = await Media.find({
    user: req.user._id,
  })
    .select(
      [
        "_id",
        "originalName",
        "mimeType",
        "fileSize",
        "mediaType",
        "cloudinaryUrl",
        "width",
        "height",
        "description",
        "tags",
        "aiSummary",
        "extractedText",
        "aiDetails",
        "embeddingModel",
        "processingStatus",
        "processingError",
        "createdAt",
      ].join(" "),
    )
    .sort({
      createdAt: -1,
    })
    .lean();

  const response = {
    success: true,
    count: media.length,
    media,
  };

  cacheSet(cacheKey, response, MEDIA_LIST_CACHE_TTL, 60);

  res.status(200).json({
    ...response,
    cache: "miss",
  });
});

/**
 * DELETE /api/media/:id
 */
const deleteMedia = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const { id } = req.params;

  const media = await Media.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!media) {
    res.status(404);
    throw new Error("Media not found.");
  }

  try {
    if (media.cloudinaryPublicId) {
      await deleteFromCloudinary(media.cloudinaryPublicId);
    }

    await Media.deleteOne({
      _id: media._id,
    });

    await invalidateUserMedia(String(req.user._id));

    res.status(200).json({
      success: true,
      message: "Media deleted successfully.",
      id: media._id,
    });
  } catch (error) {
    console.error(`[Media Delete Error]: ${error.message}`);
    throw error;
  }
});

export { uploadMedia, searchMedia, getMedia, deleteMedia };