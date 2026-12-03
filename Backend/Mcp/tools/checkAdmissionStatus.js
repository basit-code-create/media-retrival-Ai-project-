import { z } from "zod";

import User from "../../models/User.js";
import {
  findContactByEmail,
  getAdmissionPipeline,
  getContactAssociatedDeals,
  getHubSpotDeal,
} from "../../services/hubspotService.js";
import { resolveUserId } from "../config/userContext.js";
import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

export const registerCheckAdmissionStatus = (server) => {
  server.registerTool(
    "check_admission_status",
    {
      title: "Check Admission Status",
      description:
        "Check whether the signed-in user (or a given email) has already submitted " +
        "an admission application. READ-ONLY. Use before previewing to avoid " +
        "duplicate submissions.",
      inputSchema: z.object({
        email: z
          .string()
          .email()
          .optional()
          .describe("Email to check. Defaults to the signed-in user's own email."),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ email }) => {
      try {
        let targetEmail = email;

        if (!targetEmail) {
          const userId = await resolveUserId();
          const user = await User.findById(userId).select("email").lean();
          targetEmail = user?.email;
        }

        if (!targetEmail) {
          return errorResult("Could not determine an email to check.");
        }

        const contact = await findContactByEmail(targetEmail);

        if (!contact) {
          return jsonResult({
            success: true,
            email: targetEmail,
            hasContact: false,
            hasAdmissionApplication: false,
          });
        }

        const deals = await getContactAssociatedDeals(contact.id);

        if (!deals.length) {
          return jsonResult({
            success: true,
            email: targetEmail,
            hasContact: true,
            contactId: contact.id,
            hasAdmissionApplication: false,
          });
        }

        const pipeline = await getAdmissionPipeline();

        const dealDetails = await Promise.all(
          deals.map((d) => getHubSpotDeal(d.id).catch(() => null)),
        );

        const inAdmissionPipeline = dealDetails.some(
          (d) => String(d?.properties?.pipeline) === String(pipeline?.id),
        );

        return jsonResult({
          success: true,
          email: targetEmail,
          hasContact: true,
          contactId: contact.id,
          hasAdmissionApplication: inAdmissionPipeline,
        });
      } catch (err) {
        log("check_admission_status error:", err.message);
        return errorResult(err.message || "check_admission_status failed.");
      }
    },
  );
};