import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    // --------------------------------------------------
    // Chat this message belongs to
    // --------------------------------------------------

    chat: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "Chat",

      required: true,

      index: true,
    },

    // --------------------------------------------------
    // User who owns this message
    // --------------------------------------------------

    user: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "User",

      required: true,

      index: true,
    },

    // --------------------------------------------------
    // Message sender
    // --------------------------------------------------

    role: {
      type: String,

      enum: ["user", "assistant"],

      required: true,
    },

    // --------------------------------------------------
    // Message text
    // --------------------------------------------------

    content: {
      type: String,

      required: true,

      trim: true,

      maxlength: 20000,
    },

    // --------------------------------------------------
    // Semantic search results
    // --------------------------------------------------

    results: [
      {
        // ------------------------------------------------
        // Media reference
        // ------------------------------------------------

        media: {
          type: mongoose.Schema.Types.ObjectId,

          ref: "Media",
        },

        // ------------------------------------------------
        // File information
        // ------------------------------------------------

        originalName: {
          type: String,
        },

        cloudinaryUrl: {
          type: String,
        },

        mimeType: {
          type: String,
        },

        width: {
          type: Number,
        },

        height: {
          type: Number,
        },

        // ------------------------------------------------
        // Original MongoDB vector score
        // ------------------------------------------------

        score: {
          type: Number,
        },

        // ------------------------------------------------
        // CLIP score
        // ------------------------------------------------

        clipScore: {
          type: Number,
        },

        // ------------------------------------------------
        // Groq AI relevance
        // ------------------------------------------------

        groqRelevance: {
          type: Number,
        },

        // ------------------------------------------------
        // Final combined score
        // ------------------------------------------------

        finalScore: {
          type: Number,
        },

        // ------------------------------------------------
        // Groq generated metadata
        // ------------------------------------------------

        description: {
          type: String,
        },

        tags: {
          type: [String],

          default: [],
        },
      },
    ],
  },
  {
    timestamps: true,
  },
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
