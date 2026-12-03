import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import Media from "../models/Media.js";

import {
  generateTextEmbedding,
  getEmbeddingDimensions,
} from "../services/embeddingService.js";

import {
  answerChatWithGroq,
  getGroqVisionModelName,
} from "../services/groqService.js";

const IMAGE_VECTOR_INDEX = "media_vector_index";
const CONTENT_VECTOR_INDEX = "media_content_vector_index";

const CHAT_CANDIDATE_LIMIT = 20;
const FINAL_MEDIA_LIMIT = 20;

const createChat = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const { title } = req.body;

  const chatTitle =
    typeof title === "string" && title.trim()
      ? title.trim().slice(0, 100)
      : "New Chat";

  const chat = await Chat.create({
    user: req.user._id,
    title: chatTitle,
  });

  res.status(201).json({
    success: true,
    message: "Chat created successfully.",
    chat: {
      id: chat._id,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
    },
  });
});

const getChats = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const chats = await Chat.find({
    user: req.user._id,
  })
    .select("_id title createdAt updatedAt")
    .sort({
      updatedAt: -1,
    });

  res.status(200).json({
    success: true,
    count: chats.length,
    chats,
  });
});

const getChat = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error("Invalid chat ID.");
  }

  const chat = await Chat.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!chat) {
    res.status(404);
    throw new Error("Chat not found.");
  }

  const messages = await Message.find({
    chat: chat._id,
    user: req.user._id,
  }).sort({
    createdAt: 1,
  });

  res.status(200).json({
    success: true,
    chat: {
      id: chat._id,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
    },
    messages,
  });
});

const deleteChat = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error("Invalid chat ID.");
  }

  const chat = await Chat.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!chat) {
    res.status(404);
    throw new Error("Chat not found.");
  }

  await Message.deleteMany({
    chat: chat._id,
    user: req.user._id,
  });

  await Chat.deleteOne({
    _id: chat._id,
  });

  res.status(200).json({
    success: true,
    message: "Chat and its messages deleted successfully.",
    id: chat._id,
  });
});

const searchVectorCandidates = async ({ index, path, queryVector, userId }) => {
  return Media.aggregate([
    {
      $vectorSearch: {
        index,
        path,
        queryVector,
        numCandidates: 100,
        limit: CHAT_CANDIDATE_LIMIT,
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

const mergeCandidates = (imageResults, contentResults) => {
  const merged = new Map();

  for (const item of imageResults) {
    merged.set(item._id.toString(), {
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
      let hybridScore;

      if (item.imageScore > 0 && item.contentScore > 0) {
        hybridScore = 0.45 * item.imageScore + 0.55 * item.contentScore;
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
    .sort((a, b) => b.hybridScore - a.hybridScore)
    .slice(0, CHAT_CANDIDATE_LIMIT);
};

const sendMessage = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    res.status(401);
    throw new Error("Unauthorized. Please login first.");
  }

  const { id } = req.params;
  const { content } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error("Invalid chat ID.");
  }

  if (!content || typeof content !== "string") {
    res.status(400);
    throw new Error("Message content is required.");
  }

  const cleanContent = content.trim();

  if (!cleanContent) {
    res.status(400);
    throw new Error("Message content cannot be empty.");
  }

  if (cleanContent.length > 2000) {
    res.status(400);
    throw new Error("Message cannot exceed 2000 characters.");
  }

  const chat = await Chat.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!chat) {
    res.status(404);
    throw new Error("Chat not found.");
  }

  // Get recent history BEFORE saving the current user message.
  const previousMessages = await Message.find({
    chat: chat._id,
    user: req.user._id,
  })
    .select("role content createdAt")
    .sort({ createdAt: -1 })
    .limit(12)
    .lean();

  previousMessages.reverse();

  // Generate query embedding for both visual and knowledge retrieval.
  const queryEmbedding = await generateTextEmbedding(cleanContent);

  if (queryEmbedding.length !== getEmbeddingDimensions()) {
    res.status(500);
    throw new Error(
      `Invalid query embedding. Expected ${getEmbeddingDimensions()} dimensions.`,
    );
  }

  let imageResults = [];
  let contentResults = [];

  try {
    [imageResults, contentResults] = await Promise.all([
      searchVectorCandidates({
        index: IMAGE_VECTOR_INDEX,
        path: "embedding",
        queryVector: queryEmbedding,
        userId: req.user._id,
      }),
      searchVectorCandidates({
        index: CONTENT_VECTOR_INDEX,
        path: "contentEmbedding",
        queryVector: queryEmbedding,
        userId: req.user._id,
      }),
    ]);
  } catch (vectorError) {
    console.error(`[Vector Retrieval Error]: ${vectorError.message}`);

    // A temporary missing content-vector index should not kill normal chat.
    // Try visual retrieval alone.
    try {
      imageResults = await searchVectorCandidates({
        index: IMAGE_VECTOR_INDEX,
        path: "embedding",
        queryVector: queryEmbedding,
        userId: req.user._id,
      });
    } catch (imageError) {
      console.error(`[Image Vector Retrieval Error]: ${imageError.message}`);
      imageResults = [];
    }

    contentResults = [];
  }

  const candidates = mergeCandidates(imageResults, contentResults);

  // One Groq call turns retrieved knowledge + chat history + relevant images
  // into the final conversational answer.
  const groqAnswer = await answerChatWithGroq({
    query: cleanContent,
    history: previousMessages,
    candidates,
    userId: req.user._id
  });

  const candidateMap = new Map(
    candidates.map((item) => [item._id.toString(), item]),
  );

  // const selectedResults = groqAnswer.shouldShowMedia
  //   ? groqAnswer.selectedMediaIds
  //       .map((mediaId) => candidateMap.get(mediaId))
  //       .filter(Boolean)
  //       .slice(0, FINAL_MEDIA_LIMIT)
  //   : [];
// ------------------------------------------------------
// RESOLVE TOOL-SOURCED MEDIA NOT IN THE VECTOR CANDIDATE SET
// list_all_media / get_specific_photo query Mongo directly,
// so their IDs may not exist in `candidates` (vector search
// results). Backfill those from Mongo before building the
// final response payload.
// ------------------------------------------------------

if (groqAnswer.shouldShowMedia) {
  const missingIds = groqAnswer.selectedMediaIds.filter(
    (id) => !candidateMap.has(id),
  );

  const validMissingIds = missingIds.filter((id) =>
    mongoose.Types.ObjectId.isValid(id),
  );

  if (validMissingIds.length > 0) {
    const extraMedia = await Media.find({
      _id: { $in: validMissingIds },
      user: req.user._id,
      processingStatus: "completed",
    }).lean();

    for (const item of extraMedia) {
      candidateMap.set(item._id.toString(), {
        ...item,
        imageScore: 0,
        contentScore: 0,
        hybridScore: 0,
      });
    }
  }
}

const selectedResults = groqAnswer.shouldShowMedia
  ? groqAnswer.selectedMediaIds
      .map((mediaId) => candidateMap.get(mediaId))
      .filter(Boolean)
      .slice(0, FINAL_MEDIA_LIMIT)
  : [];

  const userMessage = await Message.create({
    chat: chat._id,
    user: req.user._id,
    role: "user",
    content: cleanContent,
    results: [],
  });

  const assistantContent = groqAnswer.answer;

  const assistantMessage = await Message.create({
    chat: chat._id,
    user: req.user._id,
    role: "assistant",
    content: assistantContent,
    results: selectedResults.map((item) => ({
      media: item._id,
      originalName: item.originalName,
      cloudinaryUrl: item.cloudinaryUrl,
      mimeType: item.mimeType,
      width: item.width,
      height: item.height,

      imageScore: item.imageScore,
      contentScore: item.contentScore,
      hybridScore: item.hybridScore,

      description: item.description,
      aiSummary: item.aiSummary,
      extractedText: item.extractedText,
      aiDetails: item.aiDetails,
      tags: item.tags,
    })),
  });

  if (chat.title === "New Chat") {
    chat.title = cleanContent.slice(0, 100);
  }

  chat.updatedAt = new Date();
  await chat.save();

  res.status(201).json({
    success: true,
    message: "Chat message processed successfully.",

    chat: {
      id: chat._id,
      title: chat.title,
      updatedAt: chat.updatedAt,
    },

    userMessage,
    assistantMessage,

    answer: assistantContent,

    media: selectedResults,

    meta: {
      embeddingModel: getEmbeddingDimensions()
        ? `768-d ${queryEmbedding.length}`
        : "unknown",
      embeddingDimensions: queryEmbedding.length,
      groqModel: getGroqVisionModelName(),
      intent: groqAnswer.intent,
      candidateCount: candidates.length,
      mediaReturned: selectedResults.length,
    },
  });
});

export { createChat, getChats, getChat, deleteChat, sendMessage };
