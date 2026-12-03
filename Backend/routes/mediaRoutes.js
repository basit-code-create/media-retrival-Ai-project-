import express from "express";

import {
  uploadMedia,
  searchMedia,
  getMedia,
  deleteMedia,
} from "../controllers/mediaController.js";

import { protect } from "../middleware/authMiddleware.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// --------------------------------------------------
// Authentication
// --------------------------------------------------
//
// Every media endpoint requires an authenticated user.
//

router.use(protect);

// --------------------------------------------------
// Upload Image
// --------------------------------------------------
//
// POST /api/media
//
// protect
//    ↓
// uploadImage
//    ↓
// uploadMedia
//

router.post("/", uploadImage, uploadMedia);

// --------------------------------------------------
// Semantic Media Search
// --------------------------------------------------
//
// POST /api/media/search
//

router.post("/search", searchMedia);

// --------------------------------------------------
// Get User Media
// --------------------------------------------------
//
// GET /api/media
//
// Returns all images belonging to logged-in user.
//

router.get("/", getMedia);

// --------------------------------------------------
// Delete Media
// --------------------------------------------------
//
// DELETE /api/media/:id
//
// Deletes:
// 1. Cloudinary image
// 2. MongoDB media document
//

router.delete("/:id", deleteMedia);

export default router;
