import { z } from "zod";

import {
  findContactByEmail,
  getHubSpotContact,
} from "../../services/hubspotService.js";
import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

export const registerLookupHubspotContact = (server) => {
  server.registerTool(
    "lookup_hubspot_contact",
    {
      title: "Lookup HubSpot Contact",
      description:
        "Look up a HubSpot contact by email or contact ID and return the stored " +
        "profile (AI score, AI summary, stored document URLs). READ-ONLY.",
      inputSchema: z.object({
        email: z.string().email().optional().describe("Contact email address."),
        contactId: z
          .string()
          .min(1)
          .max(64)
          .optional()
          .describe("HubSpot contact ID."),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ email, contactId }) => {
      try {
        if (!email && !contactId) {
          return errorResult("Provide either email or contactId.");
        }

        if (contactId) {
          const contact = await getHubSpotContact(contactId);
          return jsonResult({
            success: true,
            found: Boolean(contact),
            contact,
          });
        }

        const contact = await findContactByEmail(email);

        if (!contact) {
          return jsonResult({ success: true, found: false });
        }

        return jsonResult({
          success: true,
          found: true,
          contact: {
            id: contact.id,
            properties: contact.properties || {},
          },
        });
      } catch (err) {
        log("lookup_hubspot_contact error:", err.message);
        return errorResult(err.message || "lookup_hubspot_contact failed.");
      }
    },
  );
};