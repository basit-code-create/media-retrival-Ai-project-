import { z } from "zod";

import { previewAdmissionApplication } from "../../services/admissionAutoApplyService.js";
import { resolveUserId } from "../config/userContext.js";
import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

export const registerPreviewAdmissionApplication = (server) => {
  server.registerTool(
    "preview_admission_application",
    {
      title: "Preview Admission Application",
      description:
        "Preview the signed-in user's admission application WITHOUT submitting " +
        "anything. READ-ONLY and safe to call freely. " +
        "Returns the applicant's name/email/introduction, the matched documents " +
        "(CNIC/matric/fsc), and any missing items. " +
        "ALWAYS call this BEFORE submit_admission_application.",
      inputSchema: z.object({
        name: z
          .string()
          .min(3)
          .max(100)
          .optional()
          .describe("Optional name override (only if user requested a change)."),
        email: z
          .string()
          .email()
          .optional()
          .describe("Optional email override."),
        introduction: z
          .string()
          .max(500)
          .optional()
          .describe("Optional introduction override."),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async ({ name, email, introduction }) => {
      try {
        const userId = await resolveUserId();

        const result = await previewAdmissionApplication({
          userId,
          name,
          email,
          introduction,
        });

        return jsonResult(result);
      } catch (err) {
        log("preview_admission_application error:", err.message);
        return errorResult(
          err.message || "preview_admission_application failed.",
        );
      }
    },
  );
};