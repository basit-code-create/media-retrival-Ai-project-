import { z } from "zod";

import { checkAndAutoApplyAdmission } from "../../services/admissionAutoApplyService.js";
import { resolveUserId } from "../config/userContext.js";
import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

export const registerSubmitAdmissionApplication = (server) => {
  server.registerTool(
    "submit_admission_application",
    {
      title: "Submit Admission Application",
      description:
        "⚠️ WRITE OPERATION — SUBMITS a real admission application to HubSpot and " +
        "sends a confirmation email. IRREVERSIBLE.\n\n" +
        "REQUIRED WORKFLOW:\n" +
        "  1. Call preview_admission_application first.\n" +
        "  2. Show the preview to the user (name, email, message, documents).\n" +
        "  3. Wait for explicit user confirmation (e.g. 'yes', 'confirm', 'submit').\n" +
        "  4. THEN call this tool with confirmed=true.\n\n" +
        "Refuses to run unless confirmed=true.",
      inputSchema: z.object({
        confirmed: z
          .boolean()
          .describe(
            "Must be true. Refuses to submit when false or omitted — protects " +
              "against accidental writes.",
          ),
        name: z
          .string()
          .min(3)
          .max(100)
          .optional()
          .describe(
            "Optional name override — pass the same value used in preview.",
          ),
        email: z
          .string()
          .email()
          .optional()
          .describe(
            "Optional email override — pass the same value used in preview.",
          ),
        introduction: z
          .string()
          .max(500)
          .optional()
          .describe(
            "Optional introduction override — pass the same value used in preview.",
          ),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,      // ← write operation, warns clients
        idempotentHint: false,       // ← same call twice ≠ same result
        openWorldHint: true,         // ← talks to HubSpot (external system)
      },
    },
    async ({ confirmed, name, email, introduction }) => {
      if (confirmed !== true) {
        return errorResult(
          "Refused: 'confirmed' must be true. Call preview_admission_application " +
            "first, confirm with the user, then retry with confirmed=true.",
        );
      }

      try {
        const userId = await resolveUserId();

        const result = await checkAndAutoApplyAdmission({
          userId,
          name,
          email,
          introduction,
        });

        return jsonResult(result);
      } catch (err) {
        log("submit_admission_application error:", err.message);
        return errorResult(
          err.message || "submit_admission_application failed.",
        );
      }
    },
  );
};