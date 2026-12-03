// import {
//   AutoProcessor,
//   AutoTokenizer,
//   CLIPVisionModelWithProjection,
//   CLIPTextModelWithProjection,
//   RawImage,
// } from "@huggingface/transformers";

// import { withCache, hashKey } from "../utils/cache.js";

// const MODEL_NAME = "Xenova/clip-vit-large-patch14";
// const EMBEDDING_DIMENSIONS = 768;
// const MAX_QUERY_LENGTH = 200;
// const CONTENT_CHUNK_SIZE = 450;
// const CONTENT_CHUNK_OVERLAP = 75;

// let imageProcessor = null;
// let imageModel = null;
// let imageModelPromise = null;

// let textTokenizer = null;
// let textModel = null;
// let textModelPromise = null;

// const loadImageModel = async () => {
//   if (imageProcessor && imageModel) {
//     return { processor: imageProcessor, model: imageModel };
//   }

//   if (!imageModelPromise) {
//     console.log(`[AI]: Loading CLIP image model - ${MODEL_NAME}`);

//     imageModelPromise = Promise.all([
//       AutoProcessor.from_pretrained(MODEL_NAME),
//       CLIPVisionModelWithProjection.from_pretrained(MODEL_NAME),
//     ])
//       .then(([processor, model]) => {
//         imageProcessor = processor;
//         imageModel = model;

//         console.log(
//           `[AI]: CLIP image model loaded successfully (${EMBEDDING_DIMENSIONS} dimensions)`,
//         );

//         return { processor, model };
//       })
//       .catch((error) => {
//         imageModelPromise = null;
//         console.error(`[AI Image Model Error]: ${error.message}`);
//         throw error;
//       });
//   }

//   return imageModelPromise;
// };

// const loadTextModel = async () => {
//   if (textTokenizer && textModel) {
//     return { tokenizer: textTokenizer, model: textModel };
//   }

//   if (!textModelPromise) {
//     console.log(`[AI]: Loading CLIP text model - ${MODEL_NAME}`);

//     textModelPromise = Promise.all([
//       AutoTokenizer.from_pretrained(MODEL_NAME),
//       CLIPTextModelWithProjection.from_pretrained(MODEL_NAME),
//     ])
//       .then(([tokenizer, model]) => {
//         textTokenizer = tokenizer;
//         textModel = model;

//         console.log(
//           `[AI]: CLIP text model loaded successfully (${EMBEDDING_DIMENSIONS} dimensions)`,
//         );

//         return { tokenizer, model };
//       })
//       .catch((error) => {
//         textModelPromise = null;
//         console.error(`[AI Text Model Error]: ${error.message}`);
//         throw error;
//       });
//   }

//   return textModelPromise;
// };

// const normalizeEmbedding = (embedding) => {
//   const magnitude = Math.sqrt(
//     embedding.reduce((sum, value) => sum + value * value, 0),
//   );

//   if (!Number.isFinite(magnitude) || magnitude === 0) {
//     throw new Error("Embedding has invalid or zero magnitude.");
//   }

//   return embedding.map((value) => value / magnitude);
// };

// const averageEmbeddings = (embeddings) => {
//   if (!Array.isArray(embeddings) || embeddings.length === 0) {
//     throw new Error("No embeddings available for averaging.");
//   }

//   const dimensions = embeddings[0].length;

//   if (dimensions !== EMBEDDING_DIMENSIONS) {
//     throw new Error(
//       `Unexpected embedding dimensions: ${dimensions}. Expected ${EMBEDDING_DIMENSIONS}.`,
//     );
//   }

//   const averaged = new Array(dimensions).fill(0);

//   for (const embedding of embeddings) {
//     if (!Array.isArray(embedding) || embedding.length !== dimensions) {
//       throw new Error("Embedding dimensions do not match.");
//     }

//     for (let i = 0; i < dimensions; i += 1) {
//       averaged[i] += embedding[i];
//     }
//   }

//   for (let i = 0; i < dimensions; i += 1) {
//     averaged[i] /= embeddings.length;
//   }

//   return averaged;
// };

// const validateEmbedding = (embedding, label = "Embedding") => {
//   if (!Array.isArray(embedding) || embedding.length !== EMBEDDING_DIMENSIONS) {
//     throw new Error(
//       `${label} has invalid dimensions: ${
//         Array.isArray(embedding) ? embedding.length : "unknown"
//       }. Expected ${EMBEDDING_DIMENSIONS}.`,
//     );
//   }

//   return embedding;
// };

// const generateImageEmbedding = async (imageUrl) => {
//   if (!imageUrl || typeof imageUrl !== "string") {
//     throw new Error("A valid image URL is required.");
//   }

//   const { processor, model } = await loadImageModel();

//   const image = await RawImage.read(imageUrl);
//   const imageInputs = await processor(image);
//   const output = await model(imageInputs);

//   if (!output?.image_embeds?.data) {
//     throw new Error("CLIP failed to generate image embedding.");
//   }

//   const embedding = Array.from(output.image_embeds.data);
//   validateEmbedding(embedding, "Image embedding");

//   return normalizeEmbedding(embedding);
// };

// const generateSingleTextEmbedding = async (text) => {
//   const { tokenizer, model } = await loadTextModel();

//   const inputs = await tokenizer(text, {
//     padding: true,
//     truncation: true,
//   });

//   const output = await model(inputs);

//   if (!output?.text_embeds?.data) {
//     throw new Error("CLIP failed to generate text embedding.");
//   }

//   const embedding = Array.from(output.text_embeds.data);
//   validateEmbedding(embedding, "Text embedding");

//   return normalizeEmbedding(embedding);
// };

// // const generateTextEmbedding = async (text) => {
// //   if (!text || typeof text !== "string") {
// //     throw new Error("A valid text query is required.");
// //   }

// //   const cleanText = text.trim();

// //   if (!cleanText) {
// //     throw new Error("Text query cannot be empty.");
// //   }

// //   if (cleanText.length > MAX_QUERY_LENGTH) {
// //     throw new Error(`Text query cannot exceed ${MAX_QUERY_LENGTH} characters.`);
// //   }

// //   const prompts = [
// //     `a photo of ${cleanText}`,
// //     `a picture of ${cleanText}`,
// //     `an image of ${cleanText}`,
// //     `a photograph of ${cleanText}`,
// //   ];

// //   console.log(
// //     "[AI]: Generating 768-dimensional text embedding for:",
// //     cleanText,
// //   );

// //   const promptEmbeddings = [];

// //   for (const prompt of prompts) {
// //     promptEmbeddings.push(await generateSingleTextEmbedding(prompt));
// //   }

// //   return normalizeEmbedding(averageEmbeddings(promptEmbeddings));
// // };


// // Cache TTL: 7 days
// const EMBEDDING_CACHE_TTL = 60 * 60 * 24 * 7;

// const generateTextEmbedding = async (text) => {
//   if (!text || typeof text !== "string") {
//     throw new Error("A valid text query is required.");
//   }

//   const cleanText = text.trim();

//   if (!cleanText) {
//     throw new Error("Text query cannot be empty.");
//   }

//   if (cleanText.length > MAX_QUERY_LENGTH) {
//     throw new Error(`Text query cannot exceed ${MAX_QUERY_LENGTH} characters.`);
//   }

//   // ── CACHE LAYER ─────────────────────────────────────────
//   const cacheKey = `embedding:text:v1:${hashKey(cleanText)}`;

//   const { value, hit } = await withCache({
//     key: cacheKey,
//     ttlSeconds: EMBEDDING_CACHE_TTL,
//     producer: async () => {
//       const prompts = [
//         `a photo of ${cleanText}`,
//         `a picture of ${cleanText}`,
//         `an image of ${cleanText}`,
//         `a photograph of ${cleanText}`,
//       ];

//       console.log(
//         "[AI]: Cache MISS — generating 768-d text embedding for:",
//         cleanText,
//       );

//       const promptEmbeddings = [];

//       for (const prompt of prompts) {
//         promptEmbeddings.push(await generateSingleTextEmbedding(prompt));
//       }

//       return normalizeEmbedding(averageEmbeddings(promptEmbeddings));
//     },
//   });

//   if (hit) {
//     console.log("[Cache HIT] Text embedding:", cleanText);
//   }

//   return value;
// };
// const splitTextIntoChunks = (
//   text,
//   chunkSize = CONTENT_CHUNK_SIZE,
//   overlap = CONTENT_CHUNK_OVERLAP,
// ) => {
//   const cleanText = typeof text === "string" ? text.trim() : "";

//   if (!cleanText) {
//     return [];
//   }

//   const chunks = [];
//   let start = 0;

//   while (start < cleanText.length) {
//     const end = Math.min(start + chunkSize, cleanText.length);
//     const chunk = cleanText.slice(start, end).trim();

//     if (chunk) {
//       chunks.push(chunk);
//     }

//     if (end >= cleanText.length) {
//       break;
//     }

//     start = Math.max(end - overlap, start + 1);
//   }

//   return chunks;
// };

// /**
//  * Generates one 768-d CLIP text embedding for rich AI metadata.
//  *
//  * This is intentionally separate from generateTextEmbedding():
//  * user queries use a prompt ensemble, while stored document/image
//  * knowledge is embedded in chunks so OCR/resume text is not lost.
//  */
// const generateContentEmbedding = async (content) => {
//   if (!content || typeof content !== "string") {
//     return [];
//   }

//   const chunks = splitTextIntoChunks(content);

//   if (chunks.length === 0) {
//     return [];
//   }

//   console.log(
//     `[AI]: Generating content embedding from ${chunks.length} chunk(s).`,
//   );

//   const chunkEmbeddings = [];

//   for (const chunk of chunks) {
//     const embedding = await generateSingleTextEmbedding(
//       `a document describing ${chunk}`,
//     );

//     chunkEmbeddings.push(embedding);
//   }

//   return normalizeEmbedding(averageEmbeddings(chunkEmbeddings));
// };

// const getEmbeddingModelName = () => MODEL_NAME;

// const getEmbeddingDimensions = () => EMBEDDING_DIMENSIONS;

// export {
//   generateImageEmbedding,
//   generateTextEmbedding,
//   generateContentEmbedding,
//   getEmbeddingModelName,
//   getEmbeddingDimensions,
//   EMBEDDING_DIMENSIONS,
// };





import {
  AutoProcessor,
  AutoTokenizer,
  CLIPVisionModelWithProjection,
  CLIPTextModelWithProjection,
  RawImage,
} from "@huggingface/transformers";

import { withCache, hashKey } from "../utils/cache.js";

const MODEL_NAME = "Xenova/clip-vit-large-patch14";
const EMBEDDING_DIMENSIONS = 768;
const MAX_QUERY_LENGTH = 200;
const CONTENT_CHUNK_SIZE = 450;
const CONTENT_CHUNK_OVERLAP = 75;

let imageProcessor = null;
let imageModel = null;
let imageModelPromise = null;

let textTokenizer = null;
let textModel = null;
let textModelPromise = null;

const loadImageModel = async () => {
  if (imageProcessor && imageModel) {
    return { processor: imageProcessor, model: imageModel };
  }

  if (!imageModelPromise) {
    console.log(`[AI]: Loading CLIP image model - ${MODEL_NAME}`);

    imageModelPromise = Promise.all([
      AutoProcessor.from_pretrained(MODEL_NAME),
      CLIPVisionModelWithProjection.from_pretrained(MODEL_NAME),
    ])
      .then(([processor, model]) => {
        imageProcessor = processor;
        imageModel = model;

        console.log(
          `[AI]: CLIP image model loaded successfully (${EMBEDDING_DIMENSIONS} dimensions)`,
        );

        return { processor, model };
      })
      .catch((error) => {
        imageModelPromise = null;
        console.error(`[AI Image Model Error]: ${error.message}`);
        throw error;
      });
  }

  return imageModelPromise;
};

const loadTextModel = async () => {
  if (textTokenizer && textModel) {
    return { tokenizer: textTokenizer, model: textModel };
  }

  if (!textModelPromise) {
    console.log(`[AI]: Loading CLIP text model - ${MODEL_NAME}`);

    textModelPromise = Promise.all([
      AutoTokenizer.from_pretrained(MODEL_NAME),
      CLIPTextModelWithProjection.from_pretrained(MODEL_NAME),
    ])
      .then(([tokenizer, model]) => {
        textTokenizer = tokenizer;
        textModel = model;

        console.log(
          `[AI]: CLIP text model loaded successfully (${EMBEDDING_DIMENSIONS} dimensions)`,
        );

        return { tokenizer, model };
      })
      .catch((error) => {
        textModelPromise = null;
        console.error(`[AI Text Model Error]: ${error.message}`);
        throw error;
      });
  }

  return textModelPromise;
};

const normalizeEmbedding = (embedding) => {
  const magnitude = Math.sqrt(
    embedding.reduce((sum, value) => sum + value * value, 0),
  );

  if (!Number.isFinite(magnitude) || magnitude === 0) {
    throw new Error("Embedding has invalid or zero magnitude.");
  }

  return embedding.map((value) => value / magnitude);
};

const averageEmbeddings = (embeddings) => {
  if (!Array.isArray(embeddings) || embeddings.length === 0) {
    throw new Error("No embeddings available for averaging.");
  }

  const dimensions = embeddings[0].length;

  if (dimensions !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Unexpected embedding dimensions: ${dimensions}. Expected ${EMBEDDING_DIMENSIONS}.`,
    );
  }

  const averaged = new Array(dimensions).fill(0);

  for (const embedding of embeddings) {
    if (!Array.isArray(embedding) || embedding.length !== dimensions) {
      throw new Error("Embedding dimensions do not match.");
    }

    for (let i = 0; i < dimensions; i += 1) {
      averaged[i] += embedding[i];
    }
  }

  for (let i = 0; i < dimensions; i += 1) {
    averaged[i] /= embeddings.length;
  }

  return averaged;
};

const validateEmbedding = (embedding, label = "Embedding") => {
  if (!Array.isArray(embedding) || embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `${label} has invalid dimensions: ${
        Array.isArray(embedding) ? embedding.length : "unknown"
      }. Expected ${EMBEDDING_DIMENSIONS}.`,
    );
  }

  return embedding;
};

const generateImageEmbedding = async (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") {
    throw new Error("A valid image URL is required.");
  }

  const { processor, model } = await loadImageModel();

  const image = await RawImage.read(imageUrl);
  const imageInputs = await processor(image);
  const output = await model(imageInputs);

  if (!output?.image_embeds?.data) {
    throw new Error("CLIP failed to generate image embedding.");
  }

  const embedding = Array.from(output.image_embeds.data);
  validateEmbedding(embedding, "Image embedding");

  return normalizeEmbedding(embedding);
};

const generateSingleTextEmbedding = async (text) => {
  const { tokenizer, model } = await loadTextModel();

  const inputs = await tokenizer(text, {
    padding: true,
    truncation: true,
  });

  const output = await model(inputs);

  if (!output?.text_embeds?.data) {
    throw new Error("CLIP failed to generate text embedding.");
  }

  const embedding = Array.from(output.text_embeds.data);
  validateEmbedding(embedding, "Text embedding");

  return normalizeEmbedding(embedding);
};

// ------------------------------------------------------------
// BATCHED TEXT EMBEDDING
// ------------------------------------------------------------
// One CLIP forward pass for N prompts instead of N passes.
// Returns an array of normalized embeddings (one per prompt).
// Throws on any problem so callers can fall back to the
// sequential path.
// ------------------------------------------------------------
const generateBatchTextEmbeddings = async (prompts) => {
  const { tokenizer, model } = await loadTextModel();

  const inputs = await tokenizer(prompts, {
    padding: true,
    truncation: true,
  });

  const output = await model(inputs);

  const embeds = output?.text_embeds;

  if (!embeds?.data || !Array.isArray(embeds.dims) || embeds.dims.length !== 2) {
    throw new Error("CLIP failed to generate batched text embeddings.");
  }

  const [rows, dimensions] = embeds.dims;

  if (rows !== prompts.length || dimensions !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Unexpected batch embedding shape: ${rows}x${dimensions}.`,
    );
  }

  const result = [];

  for (let r = 0; r < rows; r += 1) {
    const row = Array.from(embeds.data.slice(r * dimensions, (r + 1) * dimensions));
    validateEmbedding(row, "Batched text embedding");
    result.push(normalizeEmbedding(row));
  }

  return result;
};

// Cache TTL: 7 days (a text → embedding mapping never changes)
const EMBEDDING_CACHE_TTL = 60 * 60 * 24 * 7;

// Also keep hot embeddings in process RAM for 10 minutes.
const EMBEDDING_MEMORY_TTL = 60 * 10;

const generateTextEmbedding = async (text) => {
  if (!text || typeof text !== "string") {
    throw new Error("A valid text query is required.");
  }

  const cleanText = text.trim();

  if (!cleanText) {
    throw new Error("Text query cannot be empty.");
  }

  if (cleanText.length > MAX_QUERY_LENGTH) {
    throw new Error(`Text query cannot exceed ${MAX_QUERY_LENGTH} characters.`);
  }

  // Normalize so "Red  Car" and "red car" share one cache entry.
  const normalizedForKey = cleanText.toLowerCase().replace(/\s+/g, " ");

  // ── CACHE LAYER: RAM → Redis → compute ──────────────────
  const cacheKey = `embedding:text:v1:${hashKey(normalizedForKey)}`;

  const { value } = await withCache({
    key: cacheKey,
    ttlSeconds: EMBEDDING_CACHE_TTL,
    memoryTtlSeconds: EMBEDDING_MEMORY_TTL,
    producer: async () => {
      const prompts = [
        `a photo of ${cleanText}`,
        `a picture of ${cleanText}`,
        `an image of ${cleanText}`,
        `a photograph of ${cleanText}`,
      ];

      console.log(
        "[AI]: Cache MISS — generating 768-d text embedding for:",
        cleanText,
      );

      let promptEmbeddings;

      try {
        // Fast path: 1 forward pass for all 4 prompts.
        promptEmbeddings = await generateBatchTextEmbeddings(prompts);
      } catch (batchError) {
        console.warn(
          `[AI]: Batched embedding failed (${batchError.message}) — falling back to sequential.`,
        );

        promptEmbeddings = [];

        for (const prompt of prompts) {
          promptEmbeddings.push(await generateSingleTextEmbedding(prompt));
        }
      }

      return normalizeEmbedding(averageEmbeddings(promptEmbeddings));
    },
  });

  return value;
};

const splitTextIntoChunks = (
  text,
  chunkSize = CONTENT_CHUNK_SIZE,
  overlap = CONTENT_CHUNK_OVERLAP,
) => {
  const cleanText = typeof text === "string" ? text.trim() : "";

  if (!cleanText) {
    return [];
  }

  const chunks = [];
  let start = 0;

  while (start < cleanText.length) {
    const end = Math.min(start + chunkSize, cleanText.length);
    const chunk = cleanText.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= cleanText.length) {
      break;
    }

    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
};

/**
 * Generates one 768-d CLIP text embedding for rich AI metadata.
 *
 * Separate from generateTextEmbedding(): user queries use a prompt
 * ensemble, while stored document/image knowledge is embedded in
 * chunks so OCR/resume text is not lost.
 */
const generateContentEmbedding = async (content) => {
  if (!content || typeof content !== "string") {
    return [];
  }

  const chunks = splitTextIntoChunks(content);

  if (chunks.length === 0) {
    return [];
  }

  console.log(
    `[AI]: Generating content embedding from ${chunks.length} chunk(s).`,
  );

  const chunkEmbeddings = [];

  for (const chunk of chunks) {
    const embedding = await generateSingleTextEmbedding(
      `a document describing ${chunk}`,
    );

    chunkEmbeddings.push(embedding);
  }

  return normalizeEmbedding(averageEmbeddings(chunkEmbeddings));
};

const getEmbeddingModelName = () => MODEL_NAME;

const getEmbeddingDimensions = () => EMBEDDING_DIMENSIONS;
export const warmUpEmbeddingModels = () =>
  Promise.all([loadTextModel(), loadImageModel()]);
export {
  generateImageEmbedding,
  generateTextEmbedding,
  generateContentEmbedding,
  getEmbeddingModelName,
  getEmbeddingDimensions,
  EMBEDDING_DIMENSIONS,
};