// Backend/Mcp/tools/updateAdmissionApplicationStatus.js
//
// ⚠️ WRITE OPERATION — SUPER ADMIN ONLY
//
// Lets the MCP client (Claude Desktop, etc.) change an admission
// application's status directly in HubSpot:
//
//   accepted       → sends acceptance email
//   rejected       → sends rejection email
//   under_review   → no email
//   new_submission → no email
//
// Use list_admission_applications FIRST to get the dealId.
// A `confirmed: true` flag is required to prevent accidental writes.

import { z } from "zod";

import {
  getAdmissionApplication,
  updateAdmissionDealStage,
  ADMISSION_STAGES,
} from "../../services/hubspotService.js";

import sendEmail from "../../utils/sendEmail.js";
import { getAdmissionDecisionTemplate } from "../../utils/admissionEmailTemplates.js";

import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

// ============================================================
// STATUS → HUBSPOT STAGE MAP
// ============================================================

const STATUS_TO_STAGE = {
  accepted: ADMISSION_STAGES.accepted,
  rejected: ADMISSION_STAGES.rejected,
  under_review: ADMISSION_STAGES.underReview,
  new_submission: ADMISSION_STAGES.newSubmission,
};

const SENDABLE_STATUSES = new Set(["accepted", "rejected"]);

// ============================================================
// REGISTER TOOL
// ============================================================

export const registerUpdateAdmissionApplicationStatus = (server) => {
  server.registerTool(
    "update_admission_application_status",
    {
      title: "Update Admission Application Status",

      description:
        "⚠️ WRITE OPERATION — SUPER ADMIN ONLY — IRREVERSIBLE.\n\n" +
        "Change the status of a single admission application in HubSpot:\n" +
        "  • accepted       → moves to Accepted, sends acceptance email\n" +
        "  • rejected       → moves to Rejected, sends rejection email\n" +
        "  • under_review   → moves to Under Review (no email)\n" +
        "  • new_submission → resets to New Submission (no email)\n\n" +
        "REQUIRED WORKFLOW:\n" +
        "  1. Call list_admission_applications to find the applicant's dealId.\n" +
        "  2. Show the applicant's name / email / AI score to the user and ask\n" +
        "     which status they want and whether to email the applicant.\n" +
        "  3. Wait for explicit user confirmation.\n" +
        "  4. Call this tool with confirmed=true.\n\n" +
        "One application per call. For multiple applications, call once per\n" +
        "dealId. Pass confirmed=false (or omit it) to preview without writing.",

      inputSchema: z.object({
        dealId: z
          .string()
          .min(1)
          .max(64)
          .describe(
            "HubSpot deal ID of the admission application. Obtain this from " +
              "list_admission_applications.",
          ),

        status: z
          .enum(["accepted", "rejected", "under_review", "new_submission"])
          .describe("New status for the application."),

        sendEmail: z
          .boolean()
          .optional()
          .describe(
            "Whether to email the applicant about this decision. Defaults to " +
              "true. Only takes effect when status is 'accepted' or 'rejected'.",
          ),

        confirmed: z
          .boolean()
          .describe(
            "Must be true to actually apply the change. Protects against " +
              "accidental writes — always pass true only after the user has " +
              "explicitly confirmed the status change.",
          ),
      }),

      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: true,
      },
    },

    async ({ dealId, status, sendEmail: shouldSendEmail = true, confirmed }) => {
      try {
        // ----------------------------------------------------
        // CONFIRMATION GATE
        // ----------------------------------------------------
        if (confirmed !== true) {
          return errorResult(
            "Refused: 'confirmed' must be true. Show the applicant details " +
              "and the requested status change to the user, confirm with them, " +
              "then retry with confirmed=true.",
          );
        }

        if (!dealId || typeof dealId !== "string") {
          return errorResult("A valid dealId is required.");
        }

        const stage = STATUS_TO_STAGE[status];

        if (!stage) {
          return errorResult(
            `Invalid status "${status}". Allowed: accepted, rejected, ` +
              `under_review, new_submission.`,
          );
        }

        // ----------------------------------------------------
        // FETCH APPLICATION (also validates the deal exists and
        // belongs to the admission pipeline)
        // ----------------------------------------------------
        let application = null;

        try {
          application = await getAdmissionApplication(dealId);
        } catch (fetchError) {
          if (fetchError?.status === 404) {
            return errorResult(
              `Admission application "${dealId}" was not found in HubSpot.`,
            );
          }
          throw fetchError;
        }

        if (!application) {
          return errorResult(
            `Admission application "${dealId}" is not part of the admission pipeline.`,
          );
        }

        const previousStage = application.dealStage || null;

        // ----------------------------------------------------
        // SHORT-CIRCUIT: same stage → no-op
        // ----------------------------------------------------
        if (previousStage === stage) {
          return jsonResult({
            success: true,
            dealId,
            status,
            stage,
            previousStage,
            changed: false,
            emailSent: false,
            applicant: {
              name: application.name || "",
              email: application.email || "",
            },
            message: `Application ${dealId} is already in "${status}". No change made.`,
          });
        }

        // ----------------------------------------------------
        // UPDATE HUBSPOT DEAL STAGE
        // ----------------------------------------------------
        await updateAdmissionDealStage({ dealId, stage });

        log(
          `update_admission_application_status: ${dealId} ` +
            `${previousStage || "?"} → ${stage} (${status})`,
        );

        // ----------------------------------------------------
        // OPTIONALLY EMAIL THE APPLICANT
        // ----------------------------------------------------
        let emailSent = false;
        let emailError = null;

        const canEmail =
          shouldSendEmail === true &&
          SENDABLE_STATUSES.has(status) &&
          typeof application.email === "string" &&
          application.email.trim().length > 0;

        if (canEmail) {
          try {
            await sendEmail({
              email: application.email,
              subject:
                status === "accepted"
                  ? "Admission Application Accepted"
                  : "Admission Application Update",
              html: getAdmissionDecisionTemplate({
                name: application.name,
                status,
                score: application.score,
              }),
            });

            emailSent = true;
            log(
              `update_admission_application_status: email sent to ${application.email}`,
            );
          } catch (err) {
            emailError = err?.message || "Unknown email error.";
            log(
              `update_admission_application_status email error: ${emailError}`,
            );
          }
        }

        // ----------------------------------------------------
        // BUILD RESPONSE
        // ----------------------------------------------------
        const emailLine = emailSent
          ? `A decision email has been sent to ${application.email}.`
          : !SENDABLE_STATUSES.has(status)
            ? `No email is sent for status "${status}".`
            : !shouldSendEmail
              ? "Email sending was skipped (sendEmail=false)."
              : emailError
                ? `The decision email could not be sent: ${emailError}`
                : "No email was sent.";

        return jsonResult({
          success: true,
          dealId,
          status,
          stage,
          previousStage,
          changed: true,
          emailSent,
          emailError,
          applicant: {
            name: application.name || "",
            email: application.email || "",
            score:
              typeof application.score === "number"
                ? application.score
                : null,
          },
          message:
            `Application ${dealId} status updated to "${status}". ${emailLine}`,
        });
      } catch (err) {
        log(
          "update_admission_application_status error:",
          err?.message || err,
        );
        return errorResult(
          err?.message || "update_admission_application_status failed.",
        );
      }
    },
  );
};