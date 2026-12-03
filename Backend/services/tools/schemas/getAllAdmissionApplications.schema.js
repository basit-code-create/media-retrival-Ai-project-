import { z } from "zod";

export const getAllAdmissionApplicationsSchema = z
  .object({
    status: z
      .enum([
        "all",
        "newSubmission",
        "underReview",
        "accepted",
        "rejected",
      ])
      .optional()
      .describe(
        "Admission status filter. Use all when the user asks for all applications.",
      ),

    limit: z
      .number()
      .int()
      .min(1)
      .max(20)
      .optional()
      .describe(
        "Number of applications to retrieve in this page. Keep this small to avoid large model requests.",
      ),

    search: z
      .string()
      .optional()
      .describe("Optional applicant name, email, or search text."),

    after: z
      .string()
      .optional()
      .describe("Pagination cursor from the previous tool result."),

    includeDocuments: z
      .boolean()
      .optional()
      .describe(
        "Set true only when the user asks to see uploaded document URLs or document information.",
      ),
  })
  .strict();