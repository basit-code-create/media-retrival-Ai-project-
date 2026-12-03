import { z } from "zod";

export const applySelfSchema = z
  .object({
    name: z
      .string()
      .optional()
      .describe(
        "Optional. Same override used in the preview (only set if user requested a name change).",
      ),

    email: z
      .string()
      .optional()
      .describe(
        "Optional. Same override used in the preview (only set if user requested an email change).",
      ),

    introduction: z
      .string()
      .optional()
      .describe(
        "Optional. Same introduction used in the preview (only set if the user provided one).",
      ),
  })
  .strict();