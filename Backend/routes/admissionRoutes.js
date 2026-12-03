import express from "express";

import { submitAdmissionApplication } from "../controllers/admissionController.js";

import {
  getApplications,
  getApplication,
  updateApplicationStatus,
  deleteAdmissionApplication,
} from "../controllers/admissionAdminController.js";

import { uploadAdmissionDocuments } from "../middleware/admissionUploadMiddleware.js";

const router = express.Router();

// ============================================================
// PUBLIC FORM
// ============================================================

router.post("/submit", uploadAdmissionDocuments, submitAdmissionApplication);

// ============================================================
// SUPER ADMIN
// ============================================================

// GET ALL APPLICATIONS
router.get("/admin/applications", getApplications);

// GET ONE APPLICATION
router.get("/admin/applications/:dealId", getApplication);

// UPDATE APPLICATION STATUS
router.patch("/admin/applications/:dealId/status", updateApplicationStatus);

// DELETE APPLICATION PERMANENTLY
// IMPORTANT:
// This must match the frontend request:
// DELETE /api/admission/admin/applications/:dealId
router.delete("/admin/applications/:dealId", deleteAdmissionApplication);

export default router;
