import multer from "multer";

// ============================================================
// ADMISSION DOCUMENT UPLOAD
// ============================================================
//
// Supported:
// - PDF
// - JPG
// - JPEG
// - PNG
//
// This middleware is completely separate from the existing
// media upload middleware.
// ============================================================

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/jpg",
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return callback(
      new Error(
        "Invalid file type. Only PDF, JPG, JPEG and PNG files are allowed.",
      ),
      false,
    );
  }

  callback(null, true);
};

export const uploadAdmissionDocuments = multer({
  storage,

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 6,
  },

  fileFilter,
}).fields([
  {
    name: "cnic",
    maxCount: 2,
  },
  {
    name: "matric",
    maxCount: 2,
  },
  {
    name: "fsc",
    maxCount: 2,
  },
]);
