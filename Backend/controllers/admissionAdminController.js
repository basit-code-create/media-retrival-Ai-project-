import asyncHandler from "express-async-handler";

import {
  getAdmissionApplications,
  getAdmissionApplication,
  updateAdmissionDealStage,
  deleteAdmissionApplication as deleteHubSpotAdmissionApplication,
  ADMISSION_STAGES,
} from "../services/hubspotService.js";

import sendEmail from "../utils/sendEmail.js";

import {
  getAdmissionDecisionTemplate,
} from "../utils/admissionEmailTemplates.js";

// ============================================================
// GET ALL APPLICATIONS
// ============================================================

export const getApplications = asyncHandler(
  async (req, res) => {
    const applications =
      await getAdmissionApplications();

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  },
);

// ============================================================
// GET ONE APPLICATION
// ============================================================

export const getApplication = asyncHandler(
  async (req, res) => {
    const { dealId } = req.params;

    if (!dealId) {
      res.status(400);

      throw new Error(
        "Deal ID is required.",
      );
    }

    const application =
      await getAdmissionApplication(
        dealId,
      );

    if (!application) {
      res.status(404);

      throw new Error(
        "Admission application not found.",
      );
    }

    return res.status(200).json({
      success: true,
      application,
    });
  },
);

// ============================================================
// UPDATE STATUS
// ============================================================
//
// PATCH /api/admission/admin/applications/:dealId/status
//
// Supported:
// accepted
// rejected
// under_review
// new_submission
// ============================================================

export const updateApplicationStatus =
  asyncHandler(async (req, res) => {
    const { dealId } = req.params;

    const { status } = req.body;

    const normalizedStatus =
      String(status || "")
        .trim()
        .toLowerCase();

    const stageMap = {
      accepted:
        ADMISSION_STAGES.accepted,

      rejected:
        ADMISSION_STAGES.rejected,

      under_review:
        ADMISSION_STAGES.underReview,

      new_submission:
        ADMISSION_STAGES.newSubmission,
    };

    const stage =
      stageMap[normalizedStatus];

    if (!stage) {
      res.status(400);

      throw new Error(
        "Invalid admission status.",
      );
    }

    // --------------------------------------------------------
    // Get current application
    // --------------------------------------------------------

    const application =
      await getAdmissionApplication(
        dealId,
      );

    if (!application) {
      res.status(404);

      throw new Error(
        "Admission application not found.",
      );
    }

    // --------------------------------------------------------
    // Update HubSpot Deal Stage
    // --------------------------------------------------------

    await updateAdmissionDealStage({
      dealId,
      stage,
    });

    // --------------------------------------------------------
    // Acceptance / Rejection Email
    // --------------------------------------------------------

    if (
      normalizedStatus === "accepted" ||
      normalizedStatus === "rejected"
    ) {
      try {
        await sendEmail({
          email:
            application.email,

          subject:
            normalizedStatus === "accepted"
              ? "Admission Application Accepted"
              : "Admission Application Update",

          html:
            getAdmissionDecisionTemplate({
              name:
                application.name,

              status:
                normalizedStatus,

              score:
                application.score,
            }),
        });
      } catch (emailError) {
        console.error(
          "[Admission Decision Email]",
          emailError.message,
        );
      }
    }

    return res.status(200).json({
      success: true,

      message:
        "Admission status updated successfully.",

      dealId,

      status:
        normalizedStatus,

      stage,

      email:
        normalizedStatus === "accepted" ||
        normalizedStatus === "rejected"
          ? application.email
          : null,
    });
  });

// ============================================================
// DELETE ADMISSION APPLICATION
// ============================================================
//
// DELETE /api/admission/admin/applications/:dealId
//
// Permanently removes the HubSpot contact
// and removes the associated admission deal.
//
// No MongoDB data is touched.
// ============================================================

export const deleteAdmissionApplication =
  asyncHandler(async (req, res) => {
    const { dealId } = req.params;

    const { contactId } =
      req.body || {};

    if (!dealId) {
      res.status(400);

      throw new Error(
        "Deal ID is required.",
      );
    }

    // --------------------------------------------------------
    // Get contact ID if frontend did not provide it
    // --------------------------------------------------------

    let resolvedContactId =
      contactId || null;

    if (!resolvedContactId) {
      try {
        const application =
          await getAdmissionApplication(
            dealId,
          );

        resolvedContactId =
          application?.contactId || null;
      } catch (error) {
        // If application itself is already gone,
        // we can still continue with deal deletion.
        if (error?.status !== 404) {
          throw error;
        }
      }
    }

    // --------------------------------------------------------
    // Delete from HubSpot
    // --------------------------------------------------------

    const result =
      await deleteHubSpotAdmissionApplication({
        dealId,
        contactId:
          resolvedContactId,
      });

    // --------------------------------------------------------
    // Response
    // --------------------------------------------------------

    return res.status(200).json({
      success: true,

      message:
        "Admission application permanently deleted.",

      dealId,

      contactId:
        resolvedContactId,

      result,
    });
  });