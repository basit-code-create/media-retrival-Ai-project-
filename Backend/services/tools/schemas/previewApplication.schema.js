import { z } from "zod";

export const previewApplicationSchema = z
  .object({
    name: z
      .string()
      .optional()
      .describe(
        "Optional. Only set if the user explicitly asks to preview with a different name than their account name.",
      ),

    email: z
      .string()
      .optional()
      .describe(
        "Optional. Only set if the user explicitly asks to preview with a different email.",
      ),

    introduction: z
      .string()
      .optional()
      .describe(
        "Optional. Only set if the user provides or changes a self-introduction (3-4 lines, max 500 chars).",
      ),
  })
  .strict();