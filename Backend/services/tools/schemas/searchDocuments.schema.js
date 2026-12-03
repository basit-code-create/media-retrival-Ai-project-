import { z } from "zod";

export const searchDocumentsSchema = z
  .object({
    query: z
      .string()
      .describe(
        "Natural language description of the document, image, person, object, text, or content to search for.",
      ),

    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Maximum number of matching documents to return."),
  })
  .strict();