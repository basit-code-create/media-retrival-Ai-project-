import { z } from "zod";

export const getSpecificPhotoSchema = z
  .object({
    name: z
      .string()
      .optional()
      .describe("Exact or near-exact file name."),

    tag: z.string().optional().describe("Exact tag to match."),

    id: z
      .string()
      .optional()
      .describe("Media document ID, if known."),
  })
  .strict();