import express from "express";
import { sendLiveVoiceMessage } from "../controllers/liveVoiceController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * Live Voice Conversation
 * POST /api/live-voice
 * Protected because this feature can answer
 * questions about the user's private/project data.
 */
router.post("/", protect, sendLiveVoiceMessage);

export default router;
