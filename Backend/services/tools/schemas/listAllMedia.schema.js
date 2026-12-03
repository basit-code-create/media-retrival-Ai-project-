import { z } from "zod";

export const listAllMediaSchema = z
  .object({
    limit: z
      .number()
      .int()
      .min(1)
      .max(20)
      .optional()
      .describe("Maximum number of items to return."),
  })
  .strict();