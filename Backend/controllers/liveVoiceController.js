import { generateLiveVoiceResponse } from "../services/liveVoiceService.js";
import Media from "../models/Media.js";

export const sendLiveVoiceMessage = async (req, res) => {
  try {
    // --------------------------------------------------
    // Authentication check
    // --------------------------------------------------
    if (!req.user?._id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    const { message, conversation = [] } = req.body;

    // --------------------------------------------------
    // Validate message
    // --------------------------------------------------
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Live voice message is required.",
      });
    }

    const cleanMessage = message.trim();

    // --------------------------------------------------
    // Get user's completed media
    //
    // IMPORTANT:
    // Only the logged-in user's media is retrieved.
    // Frontend cannot provide or manipulate this data.
    // --------------------------------------------------
    const media = await Media.find({
      user: req.user._id,
      processingStatus: "completed",
    })
      .select(
        [
          "_id",
          "originalName",
          "aiSummary",
          "extractedText",
          "aiDetails",
          "description",
          "tags",
          "cloudinaryUrl",
        ].join(" "),
      )
      .sort({
        createdAt: -1,
      })
      .limit(20)
      .lean();

    // --------------------------------------------------
    // Build trusted media knowledge
    // --------------------------------------------------
    const mediaKnowledge = media.map((item) => ({
      id: item._id.toString(),
      fileName: item.originalName || "",
      summary: item.aiSummary || item.description || "",
      extractedText: item.extractedText || "",
      tags: Array.isArray(item.tags) ? item.tags : [],
      aiDetails: item.aiDetails || {},
    }));

    // --------------------------------------------------
    // Generate Live Voice answer
    // --------------------------------------------------
    const result = await generateLiveVoiceResponse({
      message: cleanMessage,
      conversation,
      mediaKnowledge,
    });

    // --------------------------------------------------
    // Return response
    // --------------------------------------------------
    return res.status(200).json({
      success: true,
      answer: result.answer,
      model: result.model,
      conversation: [
        ...conversation,
        {
          role: "user",
          content: cleanMessage,
        },
        {
          role: "assistant",
          content: result.answer,
        },
      ],
    });
  } catch (error) {
    console.error("Live Voice Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Live voice AI failed.",
    });
  }
};
  