import express from "express";

import {
  createChat,
  getChats,
  getChat,
  deleteChat,
  sendMessage,
} from "../controllers/chatController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// --------------------------------------------------
// Authentication
// --------------------------------------------------
//
// Every chat endpoint requires logged-in user.
//

router.use(protect);

// --------------------------------------------------
// Create new chat
// --------------------------------------------------
//
// POST /api/chats
//

router.post("/", createChat);

// --------------------------------------------------
// Get previous chats
// --------------------------------------------------
//
// GET /api/chats
//

router.get("/", getChats);

// --------------------------------------------------
// Get single chat
// --------------------------------------------------
//
// GET /api/chats/:id
//

router.get("/:id", getChat);

// --------------------------------------------------
// Delete chat
// --------------------------------------------------
//
// DELETE /api/chats/:id
//

router.delete("/:id", deleteChat);

router.post("/:id/messages", sendMessage);
export default router;
