import multer from "multer";

// --------------------------------------------------
// Allowed Media Types
// --------------------------------------------------

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

// --------------------------------------------------
// File Size Limit
// --------------------------------------------------

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

// --------------------------------------------------
// Multer Storage
// --------------------------------------------------

// Files are kept in memory temporarily.
// We do NOT save user media permanently on the server.
//
// Flow:
//
// Client
//   ↓
// Multer memory storage
//   ↓
// Validation
//   ↓
// Cloudinary
//   ↓
// MongoDB metadata + embedding
//

const storage = multer.memoryStorage();

// --------------------------------------------------
// File Validation
// --------------------------------------------------

const fileFilter = (req, file, callback) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return callback(
      new Error(
        "Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.",
      ),
      false,
    );
  }

  callback(null, true);
};

// --------------------------------------------------
// Upload Middleware
// --------------------------------------------------

export const uploadImage = multer({
  storage,

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },

  fileFilter,
}).single("image");
