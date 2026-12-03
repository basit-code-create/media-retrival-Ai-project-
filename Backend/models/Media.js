import mongoose from "mongoose";

const mediaSchema = new mongoose.Schema(
  {
    // --------------------------------------------------
    // Owner
    // --------------------------------------------------
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // --------------------------------------------------
    // Original File Information
    // --------------------------------------------------
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },

    mimeType: {
      type: String,
      required: true,
      trim: true,
    },

    fileSize: {
      type: Number,
      required: true,
      min: 0,
    },

    // --------------------------------------------------
    // Cloudinary Information
    // --------------------------------------------------
    cloudinaryPublicId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    cloudinaryUrl: {
      type: String,
      required: true,
      trim: true,
    },

    // --------------------------------------------------
    // Media Information
    // --------------------------------------------------
    mediaType: {
      type: String,
      enum: ["image"],
      default: "image",
      required: true,
      index: true,
    },

    width: {
      type: Number,
      min: 1,
    },

    height: {
      type: Number,
      min: 1,
    },

    // --------------------------------------------------
    // AI Embeddings
    // --------------------------------------------------
    // `embedding` = visual CLIP embedding (768-d)
    // `contentEmbedding` = CLIP embedding of Groq-extracted
    // text/knowledge (768-d)
    // --------------------------------------------------
    embedding: {
      type: [Number],
      default: [],
      required: true,
    },

    contentEmbedding: {
      type: [Number],
      default: [],
      required: true,
    },

    embeddingModel: {
      type: String,
      required: true,
      trim: true,
    },

    // --------------------------------------------------
    // Rich AI Knowledge
    // --------------------------------------------------
    aiSummary: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },

    extractedText: {
      type: String,
      trim: true,
      maxlength: 12000,
      default: "",
    },

    aiDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Backward-compatible retrieval fields
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    tags: {
      type: [String],
      default: [],
    },

    // --------------------------------------------------
    // Processing State
    // --------------------------------------------------
    processingStatus: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
      index: true,
    },

    processingError: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// --------------------------------------------------
// Normal indexes
// --------------------------------------------------
mediaSchema.index({
  user: 1,
  createdAt: -1,
});

mediaSchema.index({
  user: 1,
  processingStatus: 1,
});

// --------------------------------------------------
// Model
// --------------------------------------------------
const Media = mongoose.model("Media", mediaSchema);

export default Media;
