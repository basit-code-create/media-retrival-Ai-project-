import { z } from "zod";

export const getHubspotContactSchema = z
  .object({
    contactId: z
      .string()
      .optional()
      .describe("HubSpot contact ID when known."),

    email: z
      .string()
      .optional()
      .describe(
        "Email address of the HubSpot contact when contact ID is not known.",
      ),
  })
  .strict();