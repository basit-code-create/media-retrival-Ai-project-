import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
    // --------------------------------------------------
    // User who owns this chat
    // --------------------------------------------------

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // --------------------------------------------------
    // Chat title
    // --------------------------------------------------
    // Initially generated from the first user query.
    // Example:
    // "Red car with a person"
    //

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
  },
  {
    timestamps: true,
  },
);

const Chat = mongoose.model("Chat", chatSchema);

export default Chat;
